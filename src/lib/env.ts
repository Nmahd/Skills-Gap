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

  return {
    ...getPublicEnv(),
    openRouterApiKey: requireEnv(
      "OPENROUTER_API_KEY",
      process.env.OPENROUTER_API_KEY
    ),
    openRouterBaseUrl: requireEnv(
      "OPENROUTER_BASE_URL",
      process.env.OPENROUTER_BASE_URL
    ),
    openRouterModel: requireEnv(
      "OPENROUTER_MODEL",
      process.env.OPENROUTER_MODEL
    ),
    openRouterAppTitle: requireEnv(
      "OPENROUTER_APP_TITLE",
      process.env.OPENROUTER_APP_TITLE
    ),
  };
}
