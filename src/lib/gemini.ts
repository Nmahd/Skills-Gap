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

function getGeminiClient(): { client: GoogleGenAI; model: string } {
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

function formatGeminiError(err: unknown): Error {
  const message =
    err instanceof Error ? err.message : "Unexpected error contacting Gemini.";
  const lower = message.toLowerCase();

  if (
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("rate limit") ||
    lower.includes("quota")
  ) {
    return new Error(
      "Gemini free-tier rate limit temporarily reached. Please wait a few seconds and retry."
    );
  }

  if (lower.includes("401") || lower.includes("api_key_invalid")) {
    return new Error(
      "Invalid GEMINI_API_KEY. Verify your key in Google AI Studio and .env.local."
    );
  }

  if (lower.includes("timed out") || lower.includes("timeout")) {
    return new Error("Gemini took too long to respond. Please click retry.");
  }

  return new Error(`Gemini request failed: ${message.slice(0, 300)}`);
}

async function runWithTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Gemini request timed out.")),
          ms
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function parseAndValidate<T>(raw: string, zodSchema: z.ZodType<T>): T {
  const jsonText = extractJsonString(raw);
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(
      `Failed to parse JSON from Gemini response: ${
        err instanceof Error ? err.message : "Invalid JSON"
      }`
    );
  }

  const validated = zodSchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error(
      `Gemini response failed schema validation: ${validated.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}`
    );
  }

  return validated.data;
}

export type GeminiThinkingLevel = "minimal" | "low" | "medium" | "high";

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
}): Promise<T> {
  const { client, model } = getGeminiClient();
  const { systemInstruction, steps } = buildInteractionPayload(
    options.messages,
    options.inlineDocuments
  );

  try {
    const interaction = await runWithTimeout(
      client.interactions.create({
        model,
        store: false,
        system_instruction: systemInstruction,
        input: steps,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: options.jsonSchema,
        },
        generation_config: {
          max_output_tokens: Math.max(options.maxTokens ?? 2400, 2400),
          thinking_level: options.thinkingLevel ?? "low",
        },
      }),
      35000
    );

    const { text: raw, status, errorDetail } =
      extractInteractionText(interaction);
    if (!raw) {
      const detail = errorDetail
        ? ` (${errorDetail})`
        : status && status !== "completed"
          ? ` (status: ${status})`
          : "";
      throw new Error(
        `Gemini returned an empty structured response${detail}. Please retry.`
      );
    }

    return parseAndValidate(raw, options.zodSchema);
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.startsWith("Failed to parse JSON") ||
        err.message.startsWith("Gemini response failed schema validation") ||
        err.message.startsWith("Gemini returned an empty"))
    ) {
      throw err;
    }
    throw formatGeminiError(err);
  }
}

export async function geminiChat(options: {
  messages: GeminiMessage[];
  maxTokens?: number;
  thinkingLevel?: GeminiThinkingLevel;
}): Promise<string> {
  const { client, model } = getGeminiClient();
  const { systemInstruction, steps } = buildInteractionPayload(options.messages);

  try {
    const interaction = await runWithTimeout(
      client.interactions.create({
        model,
        store: false,
        system_instruction: systemInstruction,
        input: steps,
        generation_config: {
          max_output_tokens: Math.max(options.maxTokens ?? 800, 600),
          thinking_level: options.thinkingLevel ?? "minimal",
        },
      }),
      25000
    );

    const { text, status, errorDetail } = extractInteractionText(interaction);
    if (!text) {
      const detail = errorDetail
        ? ` (${errorDetail})`
        : status && status !== "completed"
          ? ` (status: ${status})`
          : "";
      throw new Error(`Gemini returned an empty reply${detail}. Please retry.`);
    }

    return text;
  } catch (err) {
    if (
      err instanceof Error &&
      err.message.startsWith("Gemini returned an empty")
    ) {
      throw err;
    }
    throw formatGeminiError(err);
  }
}
