import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { getServerEnv } from "@/lib/env";

// Anti-abuse limits for public homepage chatbot
export const GUEST_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const GUEST_MAX_PER_DEVICE = 6; // Max 6 msgs / 15 min per PC/browser/IP
export const GUEST_MAX_PER_WIFI_SUBNET = 10; // Max 10 msgs / 15 min across same Wi-Fi (/24)
export const GUEST_COOLDOWN_MS = 5 * 1000; // 5s burst cooldown
export const QUOTA_COOKIE_NAME = "sg_guest_quota";

const MAX_TRACKED_KEYS = 2000;
const hitBuckets = new Map<string, number[]>();

interface QuotaCookiePayload {
  hits: number[];
  fp: string;
}

function getSigningKey(): Buffer {
  const { geminiApiKey } = getServerEnv();
  return crypto
    .createHash("sha256")
    .update(`skillgap-public-chat-quota:${geminiApiKey}`)
    .digest();
}

function sha256Short(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex").slice(0, 24);
}

function normalizeIp(raw: string | null | undefined): string {
  if (!raw) return "unknown";
  const first = raw.split(",")[0]?.trim() ?? "";
  if (!first) return "unknown";
  return first.replace(/^::ffff:/i, "").toLowerCase();
}

function extractClientIp(request: NextRequest): string {
  // Prefer platform-verified proxy headers first (Vercel / Cloudflare)
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) return normalizeIp(vercelIp);

  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return normalizeIp(cfIp);

  const realIp = request.headers.get("x-real-ip");
  if (realIp) return normalizeIp(realIp);

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return normalizeIp(forwarded);

  return "unknown";
}

function extractWifiSubnet(ip: string): string {
  if (ip === "unknown") return "unknown";
  // IPv4 -> /24 subnet (groups same Wi-Fi/NAT router)
  const v4 = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.\d{1,3}$/);
  if (v4) {
    return `${v4[1]}.${v4[2]}.${v4[3]}.0/24`;
  }
  // IPv6 -> /48 prefix
  const v6Parts = ip.split(":").filter(Boolean);
  if (v6Parts.length >= 3) {
    return `${v6Parts.slice(0, 3).join(":")}::/48`;
  }
  return ip;
}

function extractLocationKey(request: NextRequest, clientTimezone?: string): string {
  const country =
    request.headers.get("x-vercel-ip-country") ??
    request.headers.get("cf-ipcountry") ??
    "";
  const region = request.headers.get("x-vercel-ip-country-region") ?? "";
  const city = request.headers.get("x-vercel-ip-city") ?? "";
  const tz = (clientTimezone ?? "").trim().slice(0, 64);

  const parts = [country, region, city, tz]
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);

  return parts.length > 0 ? parts.join("|") : "loc-unknown";
}

function signQuotaCookie(payload: QuotaCookiePayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSigningKey())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyQuotaCookie(rawCookie: string | undefined): QuotaCookiePayload | null {
  if (!rawCookie) return null;
  const dotIdx = rawCookie.indexOf(".");
  if (dotIdx <= 0) return null;
  const encoded = rawCookie.slice(0, dotIdx);
  const sig = rawCookie.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningKey())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<QuotaCookiePayload>;
    if (!Array.isArray(parsed.hits)) return null;
    const cleanHits = parsed.hits.filter(
      (t): t is number => typeof t === "number" && Number.isFinite(t)
    );
    return {
      hits: cleanHits,
      fp: typeof parsed.fp === "string" ? parsed.fp : "",
    };
  } catch {
    return null;
  }
}

function pruneBuckets(now: number) {
  if (hitBuckets.size <= MAX_TRACKED_KEYS) return;
  for (const [key, times] of hitBuckets.entries()) {
    const fresh = times.filter((t) => now - t < GUEST_WINDOW_MS);
    if (fresh.length === 0) {
      hitBuckets.delete(key);
    } else {
      hitBuckets.set(key, fresh);
    }
  }
}

function getFreshHits(key: string, now: number): number[] {
  return (hitBuckets.get(key) ?? []).filter((t) => now - t < GUEST_WINDOW_MS);
}

export interface PublicChatGuardResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec?: number;
  reason?: string;
  cookieValue: string;
}

/**
 * Multi-layer anti-abuse restriction for the public homepage chatbot:
 * 1. Exact client IP (same device/NAT)
 * 2. Wi-Fi / Network subnet (/24 IPv4 or /48 IPv6)
 * 3. Geo-location + browser/hardware device fingerprint (same PC even across IP changes)
 * 4. Signed HttpOnly quota cookie (persists across serverless cold starts)
 */
export function enforcePublicChatGuard(
  request: NextRequest,
  deviceFingerprint?: string,
  clientTimezone?: string
): PublicChatGuardResult {
  const now = Date.now();
  pruneBuckets(now);

  const ip = extractClientIp(request);
  const subnet = extractWifiSubnet(ip);
  const location = extractLocationKey(request, clientTimezone);
  const ua = (request.headers.get("user-agent") ?? "unknown").slice(0, 180);
  const cleanFp = (deviceFingerprint ?? "").trim().slice(0, 128);

  const ipKey = `ip:${sha256Short(ip)}`;
  const subnetKey = `net:${sha256Short(subnet)}`;
  const deviceKey = cleanFp
    ? `dev:${sha256Short(`${cleanFp}|${ua}`)}`
    : `dev:${sha256Short(`${ip}|${ua}`)}`;
  const locationDeviceKey = `locdev:${sha256Short(
    `${location}|${cleanFp || ip}|${ua}`
  )}`;

  const existingCookie = verifyQuotaCookie(
    request.cookies.get(QUOTA_COOKIE_NAME)?.value
  );
  const cookieHits = (existingCookie?.hits ?? []).filter(
    (t) => now - t < GUEST_WINDOW_MS
  );

  const ipHits = getFreshHits(ipKey, now);
  const subnetHits = getFreshHits(subnetKey, now);
  const deviceHits = getFreshHits(deviceKey, now);
  const locDevHits = getFreshHits(locationDeviceKey, now);

  // Merge effective per-device hit count across IP, device fingerprint, location+device, and signed cookie
  const deviceEffectiveCount = Math.max(
    ipHits.length,
    deviceHits.length,
    locDevHits.length,
    cookieHits.length
  );

  const latestHit = Math.max(
    ipHits[ipHits.length - 1] ?? 0,
    deviceHits[deviceHits.length - 1] ?? 0,
    locDevHits[locDevHits.length - 1] ?? 0,
    cookieHits[cookieHits.length - 1] ?? 0
  );

  if (latestHit > 0 && now - latestHit < GUEST_COOLDOWN_MS) {
    const waitSec = Math.max(
      1,
      Math.ceil((GUEST_COOLDOWN_MS - (now - latestHit)) / 1000)
    );
    return {
      allowed: false,
      remaining: Math.max(0, GUEST_MAX_PER_DEVICE - deviceEffectiveCount),
      retryAfterSec: waitSec,
      reason: `Please wait ${waitSec}s before sending another message.`,
      cookieValue: signQuotaCookie({
        hits: cookieHits,
        fp: existingCookie?.fp || sha256Short(cleanFp || ip),
      }),
    };
  }

  if (deviceEffectiveCount >= GUEST_MAX_PER_DEVICE) {
    const oldest = Math.min(
      ipHits[0] ?? now,
      deviceHits[0] ?? now,
      locDevHits[0] ?? now,
      cookieHits[0] ?? now
    );
    const retryAfterSec = Math.max(
      1,
      Math.ceil((GUEST_WINDOW_MS - (now - oldest)) / 1000)
    );
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
      reason:
        "Guest chat limit reached for this device/network (6 messages per 15 min). Sign in free to use the full Engineering Mentor inside your dashboard.",
      cookieValue: signQuotaCookie({
        hits: cookieHits,
        fp: existingCookie?.fp || sha256Short(cleanFp || ip),
      }),
    };
  }

  if (subnet !== "unknown" && subnetHits.length >= GUEST_MAX_PER_WIFI_SUBNET) {
    const oldest = subnetHits[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((GUEST_WINDOW_MS - (now - oldest)) / 1000)
    );
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
      reason:
        "Too many guest messages from this Wi-Fi/network. Sign in free to continue inside your dashboard.",
      cookieValue: signQuotaCookie({
        hits: cookieHits,
        fp: existingCookie?.fp || sha256Short(cleanFp || ip),
      }),
    };
  }

  // Record this hit across all layers
  ipHits.push(now);
  subnetHits.push(now);
  deviceHits.push(now);
  locDevHits.push(now);
  cookieHits.push(now);

  hitBuckets.set(ipKey, ipHits);
  if (subnet !== "unknown") {
    hitBuckets.set(subnetKey, subnetHits);
  }
  hitBuckets.set(deviceKey, deviceHits);
  hitBuckets.set(locationDeviceKey, locDevHits);

  const nextUsed = Math.max(deviceEffectiveCount + 1, cookieHits.length);

  return {
    allowed: true,
    remaining: Math.max(0, GUEST_MAX_PER_DEVICE - nextUsed),
    cookieValue: signQuotaCookie({
      hits: cookieHits.slice(-GUEST_MAX_PER_DEVICE),
      fp: existingCookie?.fp || sha256Short(cleanFp || ip),
    }),
  };
}
