import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";
import { getServerEnv } from "@/lib/env";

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
  const { client, model, fallbackModel } = getGeminiClient();
  const { systemInstruction, steps } = buildInteractionPayload(
    options.messages,
    options.inlineDocuments
  );

  const totalBudgetMs = options.timeoutMs ?? 50_000;
  const startedAt = Date.now();
  const attempts: Array<{
    targetModel: string;
    thinkingLevel: GeminiThinkingLevel;
    attemptTimeoutMs: number;
  }> = [
    {
      targetModel: model,
      thinkingLevel: options.thinkingLevel ?? "minimal",
      attemptTimeoutMs: Math.min(30_000, totalBudgetMs),
    },
    {
      targetModel: fallbackModel && fallbackModel !== model ? fallbackModel : model,
      thinkingLevel: "minimal",
      attemptTimeoutMs: Math.max(15_000, totalBudgetMs - 30_000),
    },
  ];

  let lastError: GeminiApiError | null = null;

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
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
            max_output_tokens: Math.max(options.maxTokens ?? 2400, 1800),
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

      const hasNextAttempt = i < attempts.length - 1;
      if (!classified.retryable || !hasNextAttempt) {
        throw classified;
      }

      // Brief backoff on rate limits / transient overload before retry
      const backoffMs = classified.status === 429 ? 1200 : 400;
      if (totalBudgetMs - (Date.now() - startedAt) > backoffMs + 6000) {
        await sleep(backoffMs, options.signal);
      }
    } finally {
      cleanup();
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
  const { client, model, fallbackModel } = getGeminiClient();
  const { systemInstruction, steps } = buildInteractionPayload(options.messages);

  const totalBudgetMs = options.timeoutMs ?? 28_000;
  const startedAt = Date.now();
  const attempts: Array<{
    targetModel: string;
    thinkingLevel: GeminiThinkingLevel;
    attemptTimeoutMs: number;
  }> = [
    {
      targetModel: model,
      thinkingLevel: options.thinkingLevel ?? "minimal",
      attemptTimeoutMs: Math.min(16_000, totalBudgetMs),
    },
    {
      targetModel: fallbackModel && fallbackModel !== model ? fallbackModel : model,
      thinkingLevel: "minimal",
      attemptTimeoutMs: Math.max(10_000, totalBudgetMs - 16_000),
    },
  ];

  let lastError: GeminiApiError | null = null;

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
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
            max_output_tokens: Math.max(options.maxTokens ?? 700, 500),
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

      const hasNextAttempt = i < attempts.length - 1;
      if (!classified.retryable || !hasNextAttempt) {
        throw classified;
      }

      const backoffMs = classified.status === 429 ? 1000 : 350;
      if (totalBudgetMs - (Date.now() - startedAt) > backoffMs + 5000) {
        await sleep(backoffMs, options.signal);
      }
    } finally {
      cleanup();
    }
  }

  throw (
    lastError ??
    new GeminiApiError("AI reply failed after retry. Please try again.", 502, false)
  );
}
