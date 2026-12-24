"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageSquare, X, Send, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Bubble {
  role: "user" | "assistant";
  content: string;
}

const MAX_GUEST_MESSAGES = 6;
const COOLDOWN_SECONDS = 5;
const DEVICE_TOKEN_KEY = "sg_device_fp_v1";

function hashString(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (
    (h2 >>> 0).toString(16).padStart(8, "0") +
    (h1 >>> 0).toString(16).padStart(8, "0")
  );
}

function getClientDeviceFingerprint(): { deviceFp: string; timezone: string } {
  if (typeof window === "undefined") {
    return { deviceFp: "", timezone: "" };
  }
  const timezone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "unknown";
  const hardwareSignals = [
    navigator.platform || "",
    navigator.language || "",
    String(navigator.hardwareConcurrency || 0),
    String(screen.width || 0),
    String(screen.height || 0),
    String(screen.colorDepth || 0),
    timezone,
  ].join("|");

  let persistentId = "";
  try {
    persistentId = window.localStorage.getItem(DEVICE_TOKEN_KEY) ?? "";
    if (!persistentId) {
      persistentId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      window.localStorage.setItem(DEVICE_TOKEN_KEY, persistentId);
    }
  } catch {
    persistentId = "";
  }

  return {
    deviceFp: `${hashString(hardwareSignals)}-${hashString(persistentId || hardwareSignals)}`,
    timezone,
  };
}

const STARTER_PROMPTS = [
  "How does the 7-day proof sprint work?",
  "How do I import my LinkedIn or Resume skills?",
  "How is SkillGap different from a resume builder?",
];

export function LandingChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Bubble[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [remaining, setRemaining] = useState(MAX_GUEST_MESSAGES);
  const [error, setError] = useState<string | null>(null);
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, open]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function sendQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading || cooldown > 0 || remaining <= 0) return;

    setError(null);
    setFailedQuestion(null);
    // Only send clean paired history (never consecutive orphan user turns)
    const cleanHistory = messages.slice(-4);
    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    setLoading(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 32000);

    try {
      const { deviceFp, timezone } = getClientDeviceFingerprint();
      const res = await fetch("/api/public-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          history: cleanHistory,
          device_fp: deviceFp,
          timezone,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (typeof data.remaining === "number") {
        setRemaining(data.remaining);
      }
      if (!res.ok) {
        if (typeof data.retryAfter === "number" && res.status === 429) {
          setCooldown(Math.min(data.retryAfter, 60));
        }
        throw new Error(data.error ?? "Could not reach assistant.");
      }
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply ?? "" },
      ]);
      setCooldown(COOLDOWN_SECONDS);
    } catch (err) {
      // Remove the unanswered user bubble so subsequent turns never corrupt history
      setMessages((prev) => prev.slice(0, -1));
      setFailedQuestion(trimmed);
      const isAbort = err instanceof Error && err.name === "AbortError";
      setError(
        isAbort
          ? "Request timed out. Please try again."
          : err instanceof Error
          ? err.message
          : "Assistant is unavailable right now."
      );
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  const isLocked = remaining <= 0;

  return (
    <div className="fixed right-5 bottom-5 z-40">
      {open ? (
        <div
          role="dialog"
          aria-label="SkillGap Assistant"
          className="animate-fade-up flex h-[470px] w-[350px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-[#FFFFFF] shadow-lg"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#E4E4E7] bg-[#101828] px-4 py-3 text-[#FAF9F6]">
            <div>
              <p className="text-xs font-semibold">SkillGap Assistant</p>
              <p className="text-[11px] text-[#FAF9F6]/70">
                Ask about gap analysis or 7-day sprints
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="rounded-md p-1 text-[#FAF9F6]/75 transition-colors hover:bg-[#FFFFFF]/10 hover:text-[#FAF9F6]"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF9F6] p-4">
            {messages.length === 0 && (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-3 text-xs leading-relaxed text-[#101828]">
                  Hi! Ask anything about how SkillGap maps job descriptions into
                  7-day proof projects—or pick a quick question below.
                </div>
                <div className="flex flex-col gap-1.5">
                  {STARTER_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={loading || cooldown > 0 || isLocked}
                      onClick={() => void sendQuestion(q)}
                      className="rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-2 text-left text-xs font-medium text-[#101828] transition-colors hover:border-[#C2410C] disabled:opacity-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={cn(
                  "flex",
                  msg.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[88%] whitespace-pre-wrap rounded-xl px-3.5 py-2.5 text-xs leading-relaxed",
                    msg.role === "user"
                      ? "bg-[#101828] text-[#FAF9F6]"
                      : "border border-[#E4E4E7] bg-[#FFFFFF] text-[#101828]"
                  )}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#52525B]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Thinking...
              </div>
            )}

            {error && (
              <div className="flex items-start justify-between gap-2 rounded-lg border border-[#C2410C]/30 bg-[#FFF7ED] p-2.5 text-xs text-[#C2410C]">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
                {failedQuestion && !loading && cooldown <= 0 && !isLocked && (
                  <button
                    type="button"
                    onClick={() => void sendQuestion(failedQuestion)}
                    className="shrink-0 rounded-md border border-[#C2410C]/40 bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-semibold text-[#C2410C] transition-colors hover:bg-[#C2410C] hover:text-[#FAF9F6]"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Footer CTA + Composer */}
          <div className="border-t border-[#E4E4E7] bg-[#FFFFFF] p-3">
            {isLocked ? (
              <div className="rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] p-3 text-center">
                <p className="text-xs font-medium text-[#101828]">
                  Guest limit reached ({MAX_GUEST_MESSAGES}/{MAX_GUEST_MESSAGES}).
                </p>
                <Link
                  href="/auth?mode=signup"
                  className="mt-2 inline-block rounded-full bg-[#C2410C] px-4 py-1.5 text-xs font-semibold text-[#FAF9F6] hover:bg-[#9A3412]"
                >
                  Sign in free for full Mentor →
                </Link>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendQuestion(input);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  maxLength={300}
                  disabled={loading || cooldown > 0}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    cooldown > 0
                      ? `Wait ${cooldown}s...`
                      : "Ask a question..."
                  }
                  className="flex-1 rounded-lg border border-[#E4E4E7] px-3 py-2 text-xs text-[#101828] placeholder:text-[#52525B]/60 focus:border-[#101828] focus:outline-none disabled:bg-[#FAF9F6]"
                />
                <button
                  type="submit"
                  disabled={loading || cooldown > 0 || !input.trim()}
                  aria-label="Send message"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C2410C] text-[#FAF9F6] transition-colors hover:bg-[#9A3412] disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </form>
            )}

            <div className="mt-2 flex items-center justify-between text-[11px] text-[#52525B]">
              <span>
                {remaining}/{MAX_GUEST_MESSAGES} guest messages left
              </span>
              <Link
                href="/auth?mode=signup"
                className="font-semibold text-[#C2410C] hover:underline"
              >
                Start free →
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open SkillGap AI Assistant"
          className="group inline-flex items-center gap-2.5 rounded-full bg-[#101828] px-4 py-3 text-xs font-semibold text-[#FAF9F6] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1F2937] active:scale-[0.98]"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C2410C] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#C2410C]" />
          </span>
          <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
          Ask SkillGap
        </button>
      )}
    </div>
  );
}
