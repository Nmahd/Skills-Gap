function requireEnv(name: string, value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new Error(
      `Missing required environment variable: ${name}. Set it in .env.local.`
    );
  }
  return trimmed;
}

export function getPublicEnv() {
  return {
    supabaseUrl: requireEnv(
      "NEXT_PUBLIC_SUPABASE_URL",
      process.env.NEXT_PUBLIC_SUPABASE_URL
    ),
    supabasePublishableKey: requireEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ),
    appUrl: requireEnv("NEXT_PUBLIC_APP_URL", process.env.NEXT_PUBLIC_APP_URL),
  };
}

export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must only be called on the server.");
  }

  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL?.trim() || undefined;

  return {
    ...getPublicEnv(),
    geminiApiKey: requireEnv("GEMINI_API_KEY", process.env.GEMINI_API_KEY),
    geminiModel: requireEnv("GEMINI_MODEL", process.env.GEMINI_MODEL),
    geminiFallbackModel: fallbackModel,
  };
}
