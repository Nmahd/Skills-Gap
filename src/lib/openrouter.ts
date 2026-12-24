import type { z } from "zod";
import { getServerEnv } from "@/lib/env";

export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export function wrapUntrustedData(tag: string, value: string): string {
  const sanitized = value.replaceAll(`</${tag}>`, `[/${tag}]`);
  return `<${tag}>\n${sanitized}\n</${tag}>`;
}

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function callOpenRouterOnce(
  payload: Record<string, unknown>,
  reasoningConfig: { enabled: false } | { effort: "low" }
): Promise<{
  ok: boolean;
  status: number;
  content: string | null;
  errorText: string;
  model?: string;
  finishReason?: string;
}> {
  if (typeof window !== "undefined") {
    throw new Error("OpenRouter client must only run on the server.");
  }

  const env = getServerEnv();
  const endpoint = `${env.openRouterBaseUrl.replace(/\/+$/, "")}/chat/completions`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.openRouterApiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": env.appUrl,
        "X-Title": env.openRouterAppTitle,
      },
      body: JSON.stringify({
        model: env.openRouterModel,
        provider: { sort: "throughput" },
        reasoning: reasoningConfig,
        ...payload,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(14000),
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    throw new Error(
      isTimeout
        ? "AI model took too long to respond. Please click retry."
        : err instanceof Error
        ? err.message
        : "Network error contacting OpenRouter."
    );
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    return {
      ok: false,
      status: response.status,
      content: null,
      errorText: errorBody.slice(0, 300),
    };
  }

  const data = (await response.json()) as {
    model?: string;
    choices?: Array<{
      finish_reason?: string;
      message?: { content?: string | null };
    }>;
    error?: { message?: string };
  };

  if (data.error?.message) {
    return {
      ok: false,
      status: 502,
      content: null,
      errorText: data.error.message,
      model: data.model,
    };
  }

  const choice = data.choices?.[0];
  const content =
    typeof choice?.message?.content === "string" &&
    choice.message.content.trim().length > 0
      ? choice.message.content
      : null;

  return {
    ok: true,
    status: response.status,
    content,
    errorText: "",
    model: data.model,
    finishReason: choice?.finish_reason,
  };
}

async function callOpenRouter(payload: Record<string, unknown>): Promise<string> {
  // Fast path: disable reasoning for 2-4s latency on free tier
  const first = await callOpenRouterOnce(payload, { enabled: false });
  if (first.ok && first.content) {
    return first.content;
  }

  // If the routed endpoint mandates reasoning or returned empty, retry once with low reasoning effort
  const shouldRetryWithLowReasoning =
    (first.status === 400 &&
      first.errorText.toLowerCase().includes("reasoning")) ||
    (first.ok && !first.content);

  if (shouldRetryWithLowReasoning) {
    const second = await callOpenRouterOnce(payload, { effort: "low" });
    if (second.ok && second.content) {
      return second.content;
    }
    throw new Error(
      second.ok
        ? `OpenRouter returned an empty response (model: ${
            second.model ?? "unknown"
          }, finish_reason: ${second.finishReason ?? "unknown"}). Please retry.`
        : `OpenRouter request failed (${second.status}): ${second.errorText}`
    );
  }

  throw new Error(
    `OpenRouter request failed (${first.status}): ${first.errorText}`
  );
}

function parseAndValidate<T>(raw: string, zodSchema: z.ZodType<T>): T {
  const jsonText = extractJsonString(raw);
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(
      `Failed to parse JSON from AI response: ${
        err instanceof Error ? err.message : "Invalid JSON"
      }`
    );
  }

  const validated = zodSchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error(
      `AI response failed schema validation: ${validated.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}`
    );
  }

  return validated.data;
}

export async function openRouterStructured<T>(options: {
  messages: OpenRouterMessage[];
  schemaName: string;
  jsonSchema: Record<string, unknown>;
  zodSchema: z.ZodType<T>;
  temperature?: number;
  maxTokens?: number;
}): Promise<T> {
  const maxTokens = options.maxTokens ?? 1800;
  const temperature = options.temperature ?? 0.2;

  const schemaInstruction = `OUTPUT RULE: Return ONLY one valid raw JSON object (no markdown fences, no prose) matching this exact JSON Schema:\n${JSON.stringify(
    options.jsonSchema
  )}`;

  const messages: OpenRouterMessage[] = [
    { role: "system", content: schemaInstruction },
    ...options.messages,
  ];

  // Single fast throughput-sorted call + server-side Zod validation
  const raw = await callOpenRouter({
    messages,
    temperature,
    max_tokens: maxTokens,
  });

  return parseAndValidate(raw, options.zodSchema);
}

export async function openRouterChat(options: {
  messages: OpenRouterMessage[];
  temperature?: number;
  maxTokens?: number;
}): Promise<string> {
  return callOpenRouter({
    messages: options.messages,
    temperature: options.temperature ?? 0.4,
    max_tokens: options.maxTokens ?? 600,
  });
}
