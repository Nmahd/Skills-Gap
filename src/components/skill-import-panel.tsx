"use client";

import { useRef, useState } from "react";
import {
  Upload,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
} from "lucide-react";
import {
  SKILL_CATEGORIES,
  type SkillCategory,
} from "@/types/database";
import { cn } from "@/lib/utils";

export interface ExtractedSkillDraft {
  skill_name: string;
  category: SkillCategory;
  proficiency: number;
}

interface SkillImportPanelProps {
  mode: "onboarding" | "skills";
  onExtracted?: (result: {
    skills: ExtractedSkillDraft[];
    suggested_full_name: string;
    suggested_current_role: string;
  }) => void;
  onBulkSaved?: () => void;
}

export function SkillImportPanel({
  mode,
  onExtracted,
  onBulkSaved,
}: SkillImportPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<"file" | "paste">("file");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [rawText, setRawText] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [draftSkills, setDraftSkills] = useState<ExtractedSkillDraft[]>([]);

  async function handleExtract() {
    setError(null);
    setNotice(null);

    if (tab === "file" && !selectedFile) {
      setError("Select a Resume or LinkedIn PDF/DOCX/TXT file first.");
      return;
    }
    if (tab === "paste" && rawText.trim().length < 30) {
      setError("Paste at least 30 characters of your LinkedIn profile or resume.");
      return;
    }

    setExtracting(true);
    try {
      const formData = new FormData();
      if (tab === "file" && selectedFile) {
        formData.append("file", selectedFile);
      } else {
        formData.append("raw_text", rawText.trim());
      }

      const res = await fetch("/api/skills/extract", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to extract skills.");
      }

      const extracted: ExtractedSkillDraft[] = data.skills ?? [];
      if (extracted.length === 0) {
        setError(
          "No clear technical or domain skills were found. Try uploading a fuller resume or pasting your Experience & Skills section."
        );
        return;
      }

      if (mode === "skills") {
        // Immediately persist extracted skills to Supabase inventory
        const bulkRes = await fetch("/api/skills/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ skills: extracted }),
        });
        const bulkData = await bulkRes.json().catch(() => ({}));
        if (!bulkRes.ok) {
          throw new Error(
            bulkData.error ?? "Skills were extracted, but saving to DB failed."
          );
        }
        const added = (bulkData.inserted ?? []).length;
        const skipped = bulkData.skippedCount ?? 0;
        setDraftSkills([]);
        setSelectedFile(null);
        setRawText("");
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        setNotice(
          `Extracted and added ${added} new skill${
            added === 1 ? "" : "s"
          } to your inventory${
            skipped > 0 ? ` (${skipped} already existed)` : ""
          }.`
        );
        onBulkSaved?.();
      } else {
        setDraftSkills(extracted);
        setNotice(
          `Extracted ${extracted.length} skills. Review below, then click "Enter Studio" to save them.`
        );
        onExtracted?.({
          skills: extracted,
          suggested_full_name: data.suggested_full_name ?? "",
          suggested_current_role: data.suggested_current_role ?? "",
        });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not extract skills."
      );
    } finally {
      setExtracting(false);
    }
  }

  function removeDraft(skillName: string) {
    const next = draftSkills.filter((s) => s.skill_name !== skillName);
    setDraftSkills(next);
    if (mode === "onboarding") {
      onExtracted?.({
        skills: next,
        suggested_full_name: "",
        suggested_current_role: "",
      });
    }
  }

  function updateDraftLevel(skillName: string, proficiency: number) {
    const next = draftSkills.map((s) =>
      s.skill_name === skillName ? { ...s, proficiency } : s
    );
    setDraftSkills(next);
    if (mode === "onboarding") {
      onExtracted?.({
        skills: next,
        suggested_full_name: "",
        suggested_current_role: "",
      });
    }
  }

  function updateDraftCategory(skillName: string, category: SkillCategory) {
    const next = draftSkills.map((s) =>
      s.skill_name === skillName ? { ...s, category } : s
    );
    setDraftSkills(next);
    if (mode === "onboarding") {
      onExtracted?.({
        skills: next,
        suggested_full_name: "",
        suggested_current_role: "",
      });
    }
  }

  async function handleSaveToInventory() {
    if (draftSkills.length === 0) return;
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/skills/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skills: draftSkills }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to save skills.");
      }
      const added = (data.inserted ?? []).length;
      const skipped = data.skippedCount ?? 0;
      setDraftSkills([]);
      setSelectedFile(null);
      setRawText("");
      setNotice(
        `Saved ${added} new skill${added === 1 ? "" : "s"} to your inventory${
          skipped > 0 ? ` (${skipped} duplicates skipped)` : ""
        }.`
      );
      onBulkSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save skills.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-4">
        <div>
          <h2 className="text-sm font-semibold text-[#111827]">
            Auto-Import Skills from Resume or LinkedIn
          </h2>
          <p className="mt-0.5 text-xs text-[#52525B]">
            Upload your Resume or LinkedIn PDF (Profile → More → Save to PDF),
            or paste your LinkedIn Experience & Skills text.
          </p>
        </div>

        <div className="flex rounded-md border border-[#E4E4E7] bg-[#FAF9F6] p-0.5">
          <button
            type="button"
            onClick={() => setTab("file")}
            className={cn(
              "rounded px-2.5 py-1 text-xs font-medium transition-colors",
              tab === "file"
                ? "bg-[#FFFFFF] text-[#111827] shadow-2xs"
                : "text-[#52525B] hover:text-[#111827]"
            )}
          >
            Upload PDF / DOCX
          </button>
          <button
            type="button"
            onClick={() => setTab("paste")}
            className={cn(
              "rounded px-2.5 py-1 text-xs font-medium transition-colors",
              tab === "paste"
                ? "bg-[#FFFFFF] text-[#111827] shadow-2xs"
                : "text-[#52525B] hover:text-[#111827]"
            )}
          >
            GitHub Link / Paste Text
          </button>
        </div>
      </div>

      <div className="mt-4">
        {tab === "file" ? (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] ?? null);
                setError(null);
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-[#E4E4E7] bg-[#FAF9F6] px-4 py-6 text-center transition-colors hover:border-[#111827]"
            >
              {selectedFile ? (
                <>
                  <FileText
                    className="h-6 w-6 text-[#0F766E]"
                    strokeWidth={1.5}
                  />
                  <p className="mt-2 text-xs font-medium text-[#111827]">
                    {selectedFile.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#52525B]">
                    {(selectedFile.size / 1024).toFixed(0)} KB · Click to change
                    file
                  </p>
                </>
              ) : (
                <>
                  <Upload
                    className="h-6 w-6 text-[#52525B]"
                    strokeWidth={1.5}
                  />
                  <p className="mt-2 text-xs font-medium text-[#111827]">
                    Click to upload Resume or LinkedIn PDF
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#52525B]">
                    PDF, DOCX, or TXT · Max 5 MB
                  </p>
                </>
              )}
            </button>
          </div>
        ) : (
          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste a public GitHub profile URL (https://github.com/username), your portfolio link, or copy-paste your LinkedIn Experience & Skills text. (For LinkedIn, use 'Upload PDF / DOCX' with Profile → More → Save to PDF.)"
            className="w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#111827] focus:outline-none"
          />
        )}

        <div className="mt-3 flex items-center justify-end">
          <button
            type="button"
            disabled={extracting}
            onClick={() => void handleExtract()}
            className="inline-flex items-center gap-2 rounded-md bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937] disabled:opacity-50"
          >
            {extracting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {extracting ? "Extracting Skills..." : "Extract Skills Automatically"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-md border border-[#C2410C]/30 bg-[#FFF7ED] p-3 text-xs text-[#C2410C]">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="mt-3 flex items-start gap-2 rounded-md border border-[#0F766E]/30 bg-[#F0FDFA] p-3 text-xs text-[#0F766E]">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {draftSkills.length > 0 && (
        <div className="mt-4 border-t border-[#E4E4E7] pt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-semibold text-[#111827]">
              Extracted Skills ({draftSkills.length})
            </p>
            {mode === "skills" && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveToInventory()}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3 py-1.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#0D655E] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-3 w-3 animate-spin" />}
                Save All to Inventory
              </button>
            )}
          </div>

          <div className="max-h-64 divide-y divide-[#E4E4E7] overflow-y-auto rounded-md border border-[#E4E4E7]">
            {draftSkills.map((skill) => (
              <div
                key={skill.skill_name}
                className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFFFF] px-3 py-2 text-xs"
              >
                <span className="font-medium text-[#111827]">
                  {skill.skill_name}
                </span>

                <div className="flex items-center gap-2">
                  <select
                    value={skill.category}
                    onChange={(e) =>
                      updateDraftCategory(
                        skill.skill_name,
                        e.target.value as SkillCategory
                      )
                    }
                    className="rounded border border-[#E4E4E7] bg-[#FAF9F6] px-2 py-0.5 text-[11px] text-[#52525B]"
                  >
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <select
                    value={skill.proficiency}
                    onChange={(e) =>
                      updateDraftLevel(skill.skill_name, Number(e.target.value))
                    }
                    className="rounded border border-[#0F766E]/25 bg-[#F0FDFA] px-2 py-0.5 text-[11px] font-medium text-[#0F766E]"
                  >
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <option key={lvl} value={lvl}>
                        L{lvl}/5
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => removeDraft(skill.skill_name)}
                    aria-label={`Remove ${skill.skill_name}`}
                    className="rounded p-1 text-[#52525B] hover:bg-[#FFF7ED] hover:text-[#C2410C]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
