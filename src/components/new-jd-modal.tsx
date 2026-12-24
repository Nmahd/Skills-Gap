"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, AlertCircle, Loader2 } from "lucide-react";

interface NewJdModalProps {
  open: boolean;
  onClose: () => void;
}

export function NewJdModal({ open, onClose }: NewJdModalProps) {
  const router = useRouter();
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [rawJd, setRawJd] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!open) return null;

  async function handleCreateJd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/jds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_name: companyName.trim(),
          job_title: jobTitle.trim(),
          raw_jd: rawJd.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to save job description.");
      }
      setCompanyName("");
      setJobTitle("");
      setRawJd("");
      onClose();
      router.push(`/jds/${data.jd.id}`);
      router.refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create JD.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-jd-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-4">
          <div>
            <h2
              id="new-jd-modal-title"
              className="text-base font-semibold text-[#111827]"
            >
              Add Target Role
            </h2>
            <p className="text-xs text-[#52525B]">
              Paste a job description to map skill gaps & generate a 7-day proof sprint.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-[#52525B] hover:text-[#111827]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {formError && (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-[#C2410C]/30 bg-[#FFF7ED] p-3 text-xs text-[#C2410C]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateJd} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="company_name"
                className="mb-1.5 block text-xs font-medium text-[#111827]"
              >
                Company
              </label>
              <input
                id="company_name"
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Stripe, Linear, HugoBank"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="job_title"
                className="mb-1.5 block text-xs font-medium text-[#111827]"
              >
                Role Title
              </label>
              <input
                id="job_title"
                type="text"
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Staff Frontend Engineer"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="raw_jd"
                className="text-xs font-medium text-[#111827]"
              >
                Job Description
              </label>
              <span className="font-mono text-[11px] text-[#71717A]">
                {rawJd.length.toLocaleString()}/15,000
              </span>
            </div>
            <textarea
              id="raw_jd"
              required
              minLength={40}
              maxLength={15000}
              rows={7}
              value={rawJd}
              onChange={(e) => setRawJd(e.target.value)}
              placeholder="Paste requirements, stack, and responsibilities..."
              className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm leading-relaxed text-[#111827] focus:border-[#111827] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E4E4E7] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E4E4E7] px-4 py-2 text-xs font-medium text-[#52525B] hover:text-[#111827]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#1F2937] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Analyze Role
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
