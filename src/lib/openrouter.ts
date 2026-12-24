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
  payload: Record<string, unknown>
): Promise<{ content: string | null; model?: string; finishReason?: string }> {
  if (typeof window !== "undefined") {
    throw new Error("OpenRouter client must only run on the server.");
  }

  const env = getServerEnv();
  const endpoint = `${env.openRouterBaseUrl.replace(/\/+$/, "")}/chat/completions`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.openRouterApiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": env.appUrl,
      "X-Title": env.openRouterAppTitle,
    },
    body: JSON.stringify({
      model: env.openRouterModel,
      reasoning: { effort: "low" },
      ...payload,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(
      `OpenRouter request failed (${response.status}): ${errorBody.slice(0, 300)}`
    );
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
    throw new Error(`OpenRouter API error: ${data.error.message}`);
  }

  const choice = data.choices?.[0];
  const content =
    typeof choice?.message?.content === "string" &&
    choice.message.content.trim().length > 0
      ? choice.message.content
      : null;

  return {
    content,
    model: data.model,
    finishReason: choice?.finish_reason,
  };
}

async function callOpenRouter(payload: Record<string, unknown>): Promise<string> {
  let lastResult: {
    content: string | null;
    model?: string;
    finishReason?: string;
  } = { content: null };

  for (let attempt = 0; attempt < 2; attempt++) {
    lastResult = await callOpenRouterOnce(payload);
    if (lastResult.content) {
      return lastResult.content;
    }
  }

  throw new Error(
    `OpenRouter returned an empty response (model: ${
      lastResult.model ?? "unknown"
    }, finish_reason: ${lastResult.finishReason ?? "unknown"}). Please retry.`
  );
}

function parseAndValidate<T>(raw: string, zodSchema: z.ZodType<T>): T {
  const jsonText = extractJsonString(raw);
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(
      `Failed to parse structured JSON from OpenRouter: ${
        err instanceof Error ? err.message : "Invalid JSON"
      }`
    );
  }

  const validated = zodSchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error(
      `Structured AI response failed schema validation: ${validated.error.issues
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
  const maxTokens = options.maxTokens ?? 4096;
  const temperature = options.temperature ?? 0.2;

  // Attempt 1: Native OpenRouter strict json_schema
  try {
    const raw = await callOpenRouter({
      messages: options.messages,
      temperature,
      max_tokens: maxTokens,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: options.schemaName,
          strict: true,
          schema: options.jsonSchema,
        },
      },
    });
    return parseAndValidate(raw, options.zodSchema);
  } catch {
    // Attempt 2: Prompt-enforced raw JSON (works across every free-tier model even when provider rejects strict json_schema)
    const schemaInstruction = `CRITICAL OUTPUT FORMAT: Respond with ONLY a single valid JSON object (no markdown fences, no commentary) conforming strictly to this JSON Schema:\n${JSON.stringify(
      options.jsonSchema
    )}`;

    const augmentedMessages: OpenRouterMessage[] = [
      { role: "system", content: schemaInstruction },
      ...options.messages,
    ];

    const rawFallback = await callOpenRouter({
      messages: augmentedMessages,
      temperature,
      max_tokens: maxTokens,
    });

    return parseAndValidate(rawFallback, options.zodSchema);
  }
}

export async function openRouterChat(options: {
  messages: OpenRouterMessage[];
  temperature?: number;
  maxTokens?: number;
}): Promise<string> {
  return callOpenRouter({
    messages: options.messages,
    temperature: options.temperature ?? 0.4,
    max_tokens: options.maxTokens ?? 1200,
  });
}
