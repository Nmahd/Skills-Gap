function requireEnv(name: string, value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new Error(
      `Missing required environment variable: ${name}. Set it in .env.local.`
    );
  }
  return trimmed;
}

export interface FallbackAiProvider {
  name: "cerebras" | "groq" | "openrouter" | "mistral" | "nvidia";
  baseUrl: string;
  apiKey: string;
  model: string;
  extraHeaders?: Record<string, string>;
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

  const pub = getPublicEnv();
  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL?.trim() || undefined;

  // Zero-credit-card OpenAI-compatible fallback chain (ordered by free quota & speed)
  const fallbackProviders: FallbackAiProvider[] = [];

  const cerebrasKey = process.env.CEREBRAS_API_KEY?.trim();
  if (cerebrasKey) {
    fallbackProviders.push({
      name: "cerebras",
      baseUrl: "https://api.cerebras.ai/v1",
      apiKey: cerebrasKey,
      model: process.env.CEREBRAS_MODEL?.trim() || "qwen-3-32b",
    });
  }

  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    fallbackProviders.push({
      name: "groq",
      baseUrl: "https://api.groq.com/openai/v1",
      apiKey: groqKey,
      model: process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b",
    });
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey) {
    fallbackProviders.push({
      name: "openrouter",
      baseUrl: "https://openrouter.ai/api/v1",
      apiKey: openRouterKey,
      model: process.env.OPENROUTER_MODEL?.trim() || "openrouter/free",
      extraHeaders: {
        "HTTP-Referer": pub.appUrl,
        "X-Title": "SkillGap Reverse-Mapper",
      },
    });
  }

  const mistralKey = process.env.MISTRAL_API_KEY?.trim();
  if (mistralKey) {
    fallbackProviders.push({
      name: "mistral",
      baseUrl: "https://api.mistral.ai/v1",
      apiKey: mistralKey,
      model: process.env.MISTRAL_MODEL?.trim() || "mistral-small-latest",
    });
  }

  const nvidiaKey = process.env.NVIDIA_API_KEY?.trim();
  if (nvidiaKey) {
    fallbackProviders.push({
      name: "nvidia",
      baseUrl: "https://integrate.api.nvidia.com/v1",
      apiKey: nvidiaKey,
      model:
        process.env.NVIDIA_MODEL?.trim() || "meta/llama-3.3-70b-instruct",
    });
  }

  return {
    ...pub,
    geminiApiKey: requireEnv("GEMINI_API_KEY", process.env.GEMINI_API_KEY),
    geminiModel: requireEnv("GEMINI_MODEL", process.env.GEMINI_MODEL),
    geminiFallbackModel: fallbackModel,
    fallbackProviders,
  };
}
