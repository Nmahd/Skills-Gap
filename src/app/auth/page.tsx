"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getPublicEnv } from "@/lib/env";
import { SkillGapLogo } from "@/components/skillgap-logo";

function AuthFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "signin";
  const nextPath = searchParams.get("next") || "/dashboard";
  const callbackError = searchParams.get("error");

  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    callbackError === "oauth_callback_failed"
      ? "Google sign-in could not be completed. Please try again."
      : null
  );
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { appUrl } = getPublicEnv();
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${appUrl}/auth/callback?next=${encodeURIComponent(
              nextPath
            )}`,
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        if (data.session) {
          router.push(nextPath);
          router.refresh();
        } else {
          setNotice(
            "Account created. Check your inbox to confirm your email, then sign in."
          );
        }
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) {
          setError(signInErr.message);
          return;
        }
        router.push(nextPath);
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication failed unexpectedly."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleAuth() {
    setError(null);
    setNotice(null);
    setOauthLoading(true);

    try {
      const supabase = createClient();
      const { appUrl } = getPublicEnv();
      const redirectTo = `${appUrl}/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
        },
      });
      if (oauthErr) {
        setError(oauthErr.message);
        setOauthLoading(false);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Google OAuth failed to initialize."
      );
      setOauthLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F6] px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-8 flex items-center justify-center"
          aria-label="SkillGap Home"
        >
          <SkillGapLogo size="md" />
        </Link>

        <div className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-7">
          <div className="mb-6">
            <h1 className="text-xl font-semibold tracking-tight text-[#111827]">
              {mode === "signin"
                ? "Sign in to your studio"
                : "Create your studio account"}
            </h1>
            <p className="mt-1 text-sm text-[#52525B]">
              {mode === "signin"
                ? "Pick up your active gap analyses and 7-day build sprints."
                : "Map target job descriptions into verifiable proof-of-work."}
            </p>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-md border border-[#C2410C]/30 bg-[#FFF7ED] p-3 text-xs text-[#C2410C]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="mb-4 flex items-start gap-2 rounded-md border border-[#0F766E]/30 bg-[#F0FDFA] p-3 text-xs text-[#0F766E]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>{notice}</span>
            </div>
          )}

          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={oauthLoading || loading}
            className="flex w-full items-center justify-center gap-2.5 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#111827] transition-colors hover:border-[#111827] hover:bg-[#FAF9F6] disabled:opacity-50"
          >
            {oauthLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.64v3h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.96 6.72-4.96Z"
                />
              </svg>
            )}
            Continue with Google
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E4E4E7]" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#52525B]">
              or with email
            </span>
            <div className="h-px flex-1 bg-[#E4E4E7]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-medium text-[#111827]"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-2 text-sm text-[#111827] placeholder:text-[#52525B]/60 focus:border-[#111827] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-medium text-[#111827]"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-2 text-sm text-[#111827] placeholder:text-[#52525B]/60 focus:border-[#111827] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || oauthLoading}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#111827] px-4 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937] disabled:opacity-50"
            >
              {loading && (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
              )}
              {mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

          <div className="mt-5 border-t border-[#E4E4E7] pt-4 text-center text-xs text-[#52525B]">
            {mode === "signin" ? (
              <>
                New to SkillGap Studio?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError(null);
                    setNotice(null);
                  }}
                  className="font-medium text-[#111827] underline underline-offset-4"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setError(null);
                    setNotice(null);
                  }}
                  className="font-medium text-[#111827] underline underline-offset-4"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] text-sm text-[#52525B]">
          Loading authentication...
        </div>
      }
    >
      <AuthFormInner />
    </Suspense>
  );
}
