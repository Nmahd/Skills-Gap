"use client";

import { useEffect, useRef, useState } from "react";
import { X, Send, Loader2, AlertCircle, MessageSquare } from "lucide-react";
import type { ChatMessage } from "@/types/database";
import { cn } from "@/lib/utils";

interface MentorDrawerProps {
  jdId: string;
  open: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  onMessagesAppended: (newMessages: ChatMessage[]) => void;
  contextLabel: string;
  pendingDayNumber: number | null;
}

function renderFormattedContent(content: string) {
  return content.split("\n").map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <span key={lineIdx} className="block min-h-[1em]">
        {parts.map((part, partIdx) => {
          if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
            return (
              <strong key={partIdx} className="font-semibold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={partIdx}>{part}</span>;
        })}
      </span>
    );
  });
}

export function MentorDrawer({
  jdId,
  open,
  onClose,
  messages,
  onMessagesAppended,
  contextLabel,
  pendingDayNumber,
}: MentorDrawerProps) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, open]);

  if (!open) return null;

  const quickPrompts = [
    pendingDayNumber
      ? `How should I build Day ${pendingDayNumber} step-by-step?`
      : "How do I turn my missing gaps into a 7-day proof project?",
    "How should I explain these skill gaps to a recruiter?",
    "What edge cases will senior interviewers test on this project?",
  ];

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setError(null);
    setSending(true);
    setInput("");

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 36000);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ jd_id: jdId, message: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Mentor request failed.");
      }
      if (Array.isArray(data.messages)) {
        onMessagesAppended(data.messages);
      }
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setError(
        isAbort
          ? "Mentor took too long to respond. Please retry."
          : err instanceof Error
          ? err.message
          : "Could not send message."
      );
      setInput(trimmed);
    } finally {
      clearTimeout(timeoutId);
      setSending(false);
    }
  }

  return (
    <>
      {/* Backdrop on <xl viewports */}
      <div
        className="fixed inset-0 z-40 bg-[#111827]/30 xl:hidden"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        aria-label="Engineering Mentor Drawer"
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[380px] flex-col border-l border-[#E4E4E7] bg-[#FFFFFF] xl:sticky xl:top-0 xl:z-10 xl:h-screen xl:w-[380px] xl:shrink-0"
      >
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E4E4E7] px-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <MessageSquare
                className="h-4 w-4 text-[#1D4ED8]"
                strokeWidth={1.5}
              />
              <h2 className="text-sm font-semibold text-[#111827]">
                Engineering Mentor
              </h2>
            </div>
            <p className="truncate font-mono text-[11px] text-[#52525B]">
              LIVE CONTEXT · {contextLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close mentor drawer"
            className="rounded-md p-1.5 text-[#52525B] hover:bg-[#FAF9F6] hover:text-[#111827]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.length === 0 && (
            <div className="rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] p-4">
              <p className="text-xs font-medium text-[#111827]">
                Context-aware technical mentor ready.
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                I have read your target JD, matched skills, missing gaps, and
                live 7-day sprint progress. Pick a prompt below or ask anything.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={sending}
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-2 text-left text-xs text-[#111827] transition-colors hover:border-[#111827] disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                "flex flex-col",
                msg.role === "user" ? "items-end" : "items-start"
              )}
            >
              <span className="mb-1 font-mono text-[10px] uppercase tracking-wider text-[#52525B]">
                {msg.role === "user" ? "You" : "Mentor"}
              </span>
              <div
                className={cn(
                  "max-w-[92%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed",
                  msg.role === "user"
                    ? "whitespace-pre-wrap bg-[#111827] text-[#FAF9F6]"
                    : "border border-[#E4E4E7] bg-[#FAF9F6] text-[#111827]"
                )}
              >
                {msg.role === "assistant"
                  ? renderFormattedContent(msg.content)
                  : msg.content}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-[#52525B]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Thinking with your workspace context...
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-md border border-[#C2410C]/30 bg-[#FFF7ED] p-3 text-xs text-[#C2410C]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Quick chips when history exists */}
        {messages.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto border-t border-[#E4E4E7] bg-[#FAF9F6] px-4 py-2">
            {quickPrompts.slice(0, 2).map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => void sendMessage(prompt)}
                className="shrink-0 rounded border border-[#E4E4E7] bg-[#FFFFFF] px-2.5 py-1 text-[11px] text-[#52525B] hover:border-[#111827] hover:text-[#111827] disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="shrink-0 border-t border-[#E4E4E7] bg-[#FFFFFF] p-3"
        >
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage(input);
                }
              }}
              placeholder="Ask about a milestone, architecture, or gap..."
              className="flex-1 resize-none rounded-md border border-[#E4E4E7] px-3 py-2 text-xs text-[#111827] placeholder:text-[#52525B]/60 focus:border-[#111827] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#111827] text-[#FFFFFF] transition-colors hover:bg-[#1F2937] disabled:opacity-40"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
