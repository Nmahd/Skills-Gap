import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";
import { getServerEnv, type FallbackAiProvider } from "@/lib/env";

export interface GeminiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface GeminiInlineDocument {
  mimeType: "application/pdf";
  base64Data: string;
}

export type GeminiThinkingLevel = "minimal" | "low" | "medium" | "high";

export class GeminiApiError extends Error {
  readonly status: number;
  readonly retryable: boolean;

  constructor(message: string, status: number, retryable = false) {
    super(message);
    this.name = "GeminiApiError";
    this.status = status;
    this.retryable = retryable;
  }
}

export function getGeminiHttpStatus(err: unknown): number {
  if (err instanceof GeminiApiError) {
    return err.status;
  }
  return 502;
}

type TextPart = {
  type: "text";
  text: string;
};

type DocumentPart = {
  type: "document";
  mime_type: "application/pdf";
  data: string;
};

type InteractionStep =
  | {
      type: "user_input";
      content: Array<TextPart | DocumentPart>;
    }
  | {
      type: "model_output";
      content: Array<TextPart>;
    };

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

function getGeminiClient(): {
  client: GoogleGenAI;
  model: string;
  fallbackModel?: string;
  fallbackProviders: FallbackAiProvider[];
} {
  if (typeof window !== "undefined") {
    throw new Error("Gemini client must only run on the server.");
  }

  const env = getServerEnv();
  if (!cachedClient || cachedApiKey !== env.geminiApiKey) {
    cachedClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
    cachedApiKey = env.geminiApiKey;
  }

  return {
    client: cachedClient,
    model: env.geminiModel,
    fallbackModel: env.geminiFallbackModel,
    fallbackProviders: env.fallbackProviders,
  };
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

function buildInteractionPayload(
  messages: GeminiMessage[],
  inlineDocuments?: GeminiInlineDocument[]
): { systemInstruction: string | undefined; steps: InteractionStep[] } {
  const systemParts: string[] = [];
  const steps: InteractionStep[] = [];

  for (const msg of messages) {
    if (msg.role === "system") {
      if (msg.content.trim()) {
        systemParts.push(msg.content.trim());
      }
      continue;
    }

    if (msg.role === "assistant") {
      steps.push({
        type: "model_output",
        content: [{ type: "text", text: msg.content }],
      });
    } else {
      steps.push({
        type: "user_input",
        content: [{ type: "text", text: msg.content }],
      });
    }
  }

  if (inlineDocuments && inlineDocuments.length > 0) {
    const docParts: DocumentPart[] = inlineDocuments.map((doc) => ({
      type: "document",
      mime_type: doc.mimeType,
      data: doc.base64Data,
    }));

    const lastStep = steps[steps.length - 1];
    if (lastStep && lastStep.type === "user_input") {
      lastStep.content = [...docParts, ...lastStep.content];
    } else {
      steps.push({
        type: "user_input",
        content: docParts,
      });
    }
  }

  return {
    systemInstruction:
      systemParts.length > 0 ? systemParts.join("\n\n") : undefined,
    steps,
  };
}

function classifyGeminiError(err: unknown): GeminiApiError {
  if (err instanceof GeminiApiError) {
    return err;
  }

  const message =
    err instanceof Error ? err.message : "Unexpected error contacting Gemini.";
  const lower = message.toLowerCase();

  if (
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("rate limit") ||
    lower.includes("quota")
  ) {
    return new GeminiApiError(
      "AI service is temporarily busy (rate limit). Please wait a few seconds and retry.",
      429,
      true
    );
  }

  if (
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("api_key_invalid") ||
    lower.includes("permission_denied")
  ) {
    return new GeminiApiError(
      "Invalid or unauthorized GEMINI_API_KEY. Verify your key in Google AI Studio and .env.local.",
      401,
      false
    );
  }

  if (
    lower.includes("timed out") ||
    lower.includes("timeout") ||
    lower.includes("aborted") ||
    lower.includes("abort")
  ) {
    return new GeminiApiError(
      "AI took too long to respond. Please retry—your data is safe.",
      504,
      true
    );
  }

  if (
    lower.includes("503") ||
    lower.includes("500") ||
    lower.includes("502") ||
    lower.includes("504") ||
    lower.includes("unavailable") ||
    lower.includes("overloaded") ||
    lower.includes("fetch failed") ||
    lower.includes("econnreset") ||
    lower.includes("socket")
  ) {
    return new GeminiApiError(
      "AI model is temporarily overloaded. Please retry in a moment.",
      503,
      true
    );
  }

  return new GeminiApiError(
    `AI request failed: ${message.slice(0, 260)}`,
    502,
    false
  );
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new GeminiApiError("Request cancelled.", 499, false));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new GeminiApiError("Request cancelled.", 499, false));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function createLinkedController(
  timeoutMs: number,
  parentSignal?: AbortSignal
): { controller: AbortController; cleanup: () => void; didTimeout: () => boolean } {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error("Gemini request timed out."));
  }, timeoutMs);

  const onParentAbort = () => {
    controller.abort(parentSignal?.reason ?? new Error("Client disconnected."));
  };

  if (parentSignal) {
    if (parentSignal.aborted) {
      onParentAbort();
    } else {
      parentSignal.addEventListener("abort", onParentAbort, { once: true });
    }
  }

  return {
    controller,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      parentSignal?.removeEventListener("abort", onParentAbort);
    },
  };
}

function parseAndValidate<T>(raw: string, zodSchema: z.ZodType<T>): T {
  const jsonText = extractJsonString(raw);
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new GeminiApiError(
      `Failed to parse JSON from Gemini response: ${
        err instanceof Error ? err.message : "Invalid JSON"
      }`,
      502,
      true
    );
  }

  const validated = zodSchema.safeParse(parsed);
  if (!validated.success) {
    throw new GeminiApiError(
      `Gemini response failed schema validation: ${validated.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}`,
      502,
      true
    );
  }

  return validated.data;
}

function extractInteractionText(interaction: unknown): {
  text: string;
  status?: string;
  errorDetail?: string;
} {
  if (!interaction || typeof interaction !== "object") {
    return { text: "" };
  }

  const record = interaction as Record<string, unknown>;
  const status =
    typeof record.status === "string" ? record.status : undefined;
  const errorObj = record.error;
  const errorDetail =
    typeof errorObj === "string"
      ? errorObj
      : errorObj &&
          typeof errorObj === "object" &&
          "message" in errorObj &&
          typeof (errorObj as { message?: unknown }).message === "string"
        ? (errorObj as { message: string }).message
        : undefined;

  if (typeof record.output_text === "string" && record.output_text.trim()) {
    return { text: record.output_text.trim(), status, errorDetail };
  }

  // Fallback 1: scan interaction.steps for any model_output text parts
  const collected: string[] = [];
  if (Array.isArray(record.steps)) {
    for (let i = record.steps.length - 1; i >= 0; i--) {
      const step = record.steps[i] as Record<string, unknown> | undefined;
      if (!step) continue;
      if (step.type === "user_input") break;
      if (step.type === "model_output" && Array.isArray(step.content)) {
        const stepTexts: string[] = [];
        for (const item of step.content) {
          const part = item as Record<string, unknown> | undefined;
          if (part?.type === "text" && typeof part.text === "string") {
            stepTexts.push(part.text);
          }
        }
        if (stepTexts.length > 0) {
          collected.unshift(stepTexts.join(""));
        }
      }
    }
  }

  if (collected.length > 0) {
    const joined = collected.join("").trim();
    if (joined) {
      return { text: joined, status, errorDetail };
    }
  }

  // Fallback 2: scan legacy/alternate outputs array if present on wire response
  if (Array.isArray(record.outputs)) {
    const outTexts: string[] = [];
    for (const item of record.outputs) {
      const part = item as Record<string, unknown> | undefined;
      if (part?.type === "text" && typeof part.text === "string") {
        outTexts.push(part.text);
      }
    }
    const joined = outTexts.join("").trim();
    if (joined) {
      return { text: joined, status, errorDetail };
    }
  }

  return { text: "", status, errorDetail };
}

async function callOpenAiCompat(options: {
  provider: FallbackAiProvider;
  messages: GeminiMessage[];
  maxTokens: number;
  jsonSchema?: Record<string, unknown>;
  timeoutMs: number;
  signal?: AbortSignal;
}): Promise<string> {
  const { provider, messages, maxTokens, jsonSchema, timeoutMs, signal } =
    options;

  const formattedMessages = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  if (jsonSchema) {
    const schemaInstruction = `CRITICAL: Return ONLY a single valid JSON object matching this exact JSON Schema (no markdown fences, no commentary):\n${JSON.stringify(jsonSchema)}`;
    if (formattedMessages[0]?.role === "system") {
      formattedMessages[0] = {
        role: "system",
        content: `${formattedMessages[0].content}\n\n${schemaInstruction}`,
      };
    } else {
      formattedMessages.unshift({ role: "system", content: schemaInstruction });
    }
  }

  const executeRequest = async (useJsonFormat: boolean): Promise<Response> => {
    const { controller, cleanup, didTimeout } = createLinkedController(
      timeoutMs,
      signal
    );
    try {
      const body: Record<string, unknown> = {
        model: provider.model,
        messages: formattedMessages,
        max_tokens: maxTokens,
        temperature: jsonSchema ? 0.2 : 0.6,
      };
      if (useJsonFormat) {
        body.response_format = { type: "json_object" };
      }

      return await fetch(`${provider.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${provider.apiKey}`,
          ...(provider.extraHeaders ?? {}),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (err) {
      if (signal?.aborted && !didTimeout()) {
        throw new GeminiApiError("Request cancelled by client.", 499, false);
      }
      if (didTimeout()) {
        throw new GeminiApiError(
          `Fallback provider (${provider.name}) timed out.`,
          504,
          true
        );
      }
      throw classifyGeminiError(err);
    } finally {
      cleanup();
    }
  };

  let res = await executeRequest(Boolean(jsonSchema));
  // Some free open-source models reject response_format: { type: "json_object" } with 400
  if (jsonSchema && res.status === 400) {
    res = await executeRequest(false);
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    if (res.status === 429) {
      throw new GeminiApiError(
        "AI service is temporarily busy (rate limit). Please wait a few seconds and retry.",
        429,
        true
      );
    }
    throw new GeminiApiError(
      `Fallback (${provider.name}) HTTP ${res.status}: ${errText.slice(0, 180)}`,
      res.status >= 500 ? 503 : 502,
      res.status >= 500 || res.status === 429
    );
  }

  const payload = (await res.json()) as {
    choices?: Array<{
      message?: { content?: string | null };
    }>;
  };
  const content = payload.choices?.[0]?.message?.content?.trim() ?? "";
  if (!content) {
    throw new GeminiApiError(
      `Fallback (${provider.name}) returned an empty response.`,
      502,
      true
    );
  }
  return content;
}

export async function geminiStructured<T>(options: {
  messages: GeminiMessage[];
  schemaName: string;
  jsonSchema: Record<string, unknown>;
  zodSchema: z.ZodType<T>;
  maxTokens?: number;
  thinkingLevel?: GeminiThinkingLevel;
  inlineDocuments?: GeminiInlineDocument[];
  timeoutMs?: number;
  signal?: AbortSignal;
}): Promise<T> {
  const { client, model, fallbackModel, fallbackProviders } = getGeminiClient();
  const { systemInstruction, steps } = buildInteractionPayload(
    options.messages,
    options.inlineDocuments
  );

  const hasInlineDocs = Boolean(options.inlineDocuments?.length);
  const canUseCompatFallbacks = !hasInlineDocs && fallbackProviders.length > 0;
  const totalBudgetMs = options.timeoutMs ?? 50_000;
  const startedAt = Date.now();
  const maxOutputTokens = Math.max(options.maxTokens ?? 2400, 1800);

  const geminiAttempts: Array<{
    targetModel: string;
    thinkingLevel: GeminiThinkingLevel;
    attemptTimeoutMs: number;
  }> = [
    {
      targetModel: model,
      thinkingLevel: options.thinkingLevel ?? "minimal",
      attemptTimeoutMs: Math.min(28_000, totalBudgetMs),
    },
  ];

  if (fallbackModel && fallbackModel !== model) {
    geminiAttempts.push({
      targetModel: fallbackModel,
      thinkingLevel: "minimal",
      attemptTimeoutMs: Math.max(15_000, totalBudgetMs - 28_000),
    });
  } else if (!canUseCompatFallbacks) {
    // Only retry the same Gemini model if no external fallback providers are configured
    geminiAttempts.push({
      targetModel: model,
      thinkingLevel: "minimal",
      attemptTimeoutMs: Math.max(15_000, totalBudgetMs - 28_000),
    });
  }

  let lastError: GeminiApiError | null = null;

  for (let i = 0; i < geminiAttempts.length; i++) {
    const attempt = geminiAttempts[i];
    const remainingBudget = totalBudgetMs - (Date.now() - startedAt);
    if (remainingBudget < 5_000) break;

    const effectiveTimeout = Math.min(attempt.attemptTimeoutMs, remainingBudget);
    const { controller, cleanup, didTimeout } = createLinkedController(
      effectiveTimeout,
      options.signal
    );

    try {
      const interaction = await client.interactions.create(
        {
          model: attempt.targetModel,
          store: false,
          system_instruction: systemInstruction,
          input: steps,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: options.jsonSchema,
          },
          generation_config: {
            max_output_tokens: maxOutputTokens,
            thinking_level: attempt.thinkingLevel,
          },
        },
        {
          timeout: effectiveTimeout,
          maxRetries: 0,
          fetchOptions: { signal: controller.signal },
        }
      );

      const { text: raw, status, errorDetail } =
        extractInteractionText(interaction);
      if (!raw) {
        const detail = errorDetail
          ? ` (${errorDetail})`
          : status && status !== "completed"
            ? ` (status: ${status})`
            : "";
        throw new GeminiApiError(
          `Gemini returned an empty structured response${detail}. Please retry.`,
          502,
          true
        );
      }

      return parseAndValidate(raw, options.zodSchema);
    } catch (err) {
      if (options.signal?.aborted && !didTimeout()) {
        throw new GeminiApiError("Request cancelled by client.", 499, false);
      }
      const classified = didTimeout()
        ? new GeminiApiError(
            "AI took too long to respond. Please retry—your data is safe.",
            504,
            true
          )
        : classifyGeminiError(err);

      lastError = classified;

      const hasNextGeminiAttempt = i < geminiAttempts.length - 1;
      if (!classified.retryable) {
        if (canUseCompatFallbacks) break;
        throw classified;
      }

      if (hasNextGeminiAttempt) {
        const backoffMs = classified.status === 429 ? 800 : 350;
        if (totalBudgetMs - (Date.now() - startedAt) > backoffMs + 6000) {
          await sleep(backoffMs, options.signal);
        }
      }
    } finally {
      cleanup();
    }
  }

  // Cascade immediately to zero-card OpenAI-compatible fallback providers (Cerebras -> Groq -> OpenRouter -> NVIDIA)
  if (canUseCompatFallbacks) {
    for (const provider of fallbackProviders) {
      const remainingBudget = totalBudgetMs - (Date.now() - startedAt);
      if (remainingBudget < 5_000) break;

      try {
        console.warn(
          `[AI Failover] Gemini (${lastError?.status ?? "err"}) -> ${provider.name} (${provider.model})`
        );
        const raw = await callOpenAiCompat({
          provider,
          messages: options.messages,
          maxTokens: maxOutputTokens,
          jsonSchema: options.jsonSchema,
          timeoutMs: Math.min(24_000, remainingBudget),
          signal: options.signal,
        });
        return parseAndValidate(raw, options.zodSchema);
      } catch (err) {
        if (options.signal?.aborted) {
          throw new GeminiApiError("Request cancelled by client.", 499, false);
        }
        lastError =
          err instanceof GeminiApiError ? err : classifyGeminiError(err);
      }
    }
  }

  throw (
    lastError ??
    new GeminiApiError(
      "AI request failed after retry. Please try again.",
      502,
      false
    )
  );
}

export async function geminiChat(options: {
  messages: GeminiMessage[];
  maxTokens?: number;
  thinkingLevel?: GeminiThinkingLevel;
  timeoutMs?: number;
  signal?: AbortSignal;
}): Promise<string> {
  const { client, model, fallbackModel, fallbackProviders } = getGeminiClient();
  const { systemInstruction, steps } = buildInteractionPayload(options.messages);

  const canUseCompatFallbacks = fallbackProviders.length > 0;
  const totalBudgetMs = options.timeoutMs ?? 28_000;
  const startedAt = Date.now();
  const maxOutputTokens = Math.max(options.maxTokens ?? 700, 500);

  const geminiAttempts: Array<{
    targetModel: string;
    thinkingLevel: GeminiThinkingLevel;
    attemptTimeoutMs: number;
  }> = [
    {
      targetModel: model,
      thinkingLevel: options.thinkingLevel ?? "minimal",
      attemptTimeoutMs: Math.min(15_000, totalBudgetMs),
    },
  ];

  if (fallbackModel && fallbackModel !== model) {
    geminiAttempts.push({
      targetModel: fallbackModel,
      thinkingLevel: "minimal",
      attemptTimeoutMs: Math.max(10_000, totalBudgetMs - 15_000),
    });
  } else if (!canUseCompatFallbacks) {
    geminiAttempts.push({
      targetModel: model,
      thinkingLevel: "minimal",
      attemptTimeoutMs: Math.max(10_000, totalBudgetMs - 15_000),
    });
  }

  let lastError: GeminiApiError | null = null;

  for (let i = 0; i < geminiAttempts.length; i++) {
    const attempt = geminiAttempts[i];
    const remainingBudget = totalBudgetMs - (Date.now() - startedAt);
    if (remainingBudget < 4_000) break;

    const effectiveTimeout = Math.min(attempt.attemptTimeoutMs, remainingBudget);
    const { controller, cleanup, didTimeout } = createLinkedController(
      effectiveTimeout,
      options.signal
    );

    try {
      const interaction = await client.interactions.create(
        {
          model: attempt.targetModel,
          store: false,
          system_instruction: systemInstruction,
          input: steps,
          generation_config: {
            max_output_tokens: maxOutputTokens,
            thinking_level: attempt.thinkingLevel,
          },
        },
        {
          timeout: effectiveTimeout,
          maxRetries: 0,
          fetchOptions: { signal: controller.signal },
        }
      );

      const { text, status, errorDetail } = extractInteractionText(interaction);
      if (!text) {
        const detail = errorDetail
          ? ` (${errorDetail})`
          : status && status !== "completed"
            ? ` (status: ${status})`
            : "";
        throw new GeminiApiError(
          `Gemini returned an empty reply${detail}. Please retry.`,
          502,
          true
        );
      }

      return text;
    } catch (err) {
      if (options.signal?.aborted && !didTimeout()) {
        throw new GeminiApiError("Request cancelled by client.", 499, false);
      }
      const classified = didTimeout()
        ? new GeminiApiError(
            "AI took too long to respond. Please retry.",
            504,
            true
          )
        : classifyGeminiError(err);

      lastError = classified;

      const hasNextGeminiAttempt = i < geminiAttempts.length - 1;
      if (!classified.retryable) {
        if (canUseCompatFallbacks) break;
        throw classified;
      }

      if (hasNextGeminiAttempt) {
        const backoffMs = classified.status === 429 ? 700 : 300;
        if (totalBudgetMs - (Date.now() - startedAt) > backoffMs + 5000) {
          await sleep(backoffMs, options.signal);
        }
      }
    } finally {
      cleanup();
    }
  }

  // Cascade immediately to zero-card OpenAI-compatible fallback providers
  if (canUseCompatFallbacks) {
    for (const provider of fallbackProviders) {
      const remainingBudget = totalBudgetMs - (Date.now() - startedAt);
      if (remainingBudget < 4_000) break;

      try {
        console.warn(
          `[AI Failover] Gemini chat (${lastError?.status ?? "err"}) -> ${provider.name} (${provider.model})`
        );
        return await callOpenAiCompat({
          provider,
          messages: options.messages,
          maxTokens: maxOutputTokens,
          timeoutMs: Math.min(16_000, remainingBudget),
          signal: options.signal,
        });
      } catch (err) {
        if (options.signal?.aborted) {
          throw new GeminiApiError("Request cancelled by client.", 499, false);
        }
        lastError =
          err instanceof GeminiApiError ? err : classifyGeminiError(err);
      }
    }
  }

  throw (
    lastError ??
    new GeminiApiError("AI reply failed after retry. Please try again.", 502, false)
  );
}
