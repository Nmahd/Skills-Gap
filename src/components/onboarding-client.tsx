"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, AlertCircle, ArrowRight } from "lucide-react";
import {
  SkillImportPanel,
  type ExtractedSkillDraft,
} from "@/components/skill-import-panel";
import { SkillGapLogo } from "@/components/skillgap-logo";
import type { ExperienceLevel } from "@/types/database";

interface OnboardingClientProps {
  userEmail: string | null;
}

const EXPERIENCE_LEVELS: Array<{ value: ExperienceLevel; label: string }> = [
  { value: "student", label: "Student / Fresh Grad" },
  { value: "junior", label: "Junior (0–2 yrs)" },
  { value: "mid", label: "Mid-Level (2–5 yrs)" },
  { value: "senior", label: "Senior (5–8 yrs)" },
  { value: "lead", label: "Staff / Lead (8+ yrs)" },
];

export function OnboardingClient({ userEmail }: OnboardingClientProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [currentTitle, setCurrentTitle] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [experienceLevel, setExperienceLevel] =
    useState<ExperienceLevel>("mid");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [extractedSkills, setExtractedSkills] = useState<ExtractedSkillDraft[]>(
    []
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCompleteOnboarding(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          current_title: currentTitle.trim(),
          target_role: targetRole.trim(),
          experience_level: experienceLevel,
          linkedin_url: linkedinUrl.trim(),
          skills: extractedSkills,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to complete onboarding.");
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save onboarding profile."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] px-4 py-10">
      <div className="mx-auto max-w-2xl">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SkillGapLogo size="md" />
            <span className="text-xs text-[#52525B]">
              · Onboarding ({userEmail ?? "New Account"})
            </span>
          </div>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
            Set up your career baseline
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Upload your Resume or LinkedIn PDF to auto-populate your skills in
            seconds, then confirm your target role.
          </p>
        </div>

        {/* Step 1: Auto-Import Skills from Resume / LinkedIn */}
        <div className="mb-6">
          <SkillImportPanel
            mode="onboarding"
            onExtracted={(result) => {
              setExtractedSkills(result.skills);
              if (result.suggested_full_name && !fullName.trim()) {
                setFullName(result.suggested_full_name);
              }
              if (result.suggested_current_role) {
                if (!currentTitle.trim()) {
                  setCurrentTitle(result.suggested_current_role);
                }
                if (!targetRole.trim()) {
                  setTargetRole(result.suggested_current_role);
                }
              }
            }}
          />
        </div>

        {/* Step 2: Profile & Target Role Form */}
        <form
          onSubmit={handleCompleteOnboarding}
          className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-6"
        >
          <div className="mb-4 border-b border-[#E4E4E7] pb-3">
            <h2 className="text-sm font-semibold text-[#111827]">
              Profile & Target Role
            </h2>
            <p className="text-xs text-[#52525B]">
              Used to personalize your Gap Analysis and 7-day proof blueprints.
            </p>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-md border border-[#C2410C]/30 bg-[#FFF7ED] p-3 text-xs text-[#C2410C]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="full_name"
                className="mb-1.5 block text-xs font-medium text-[#111827]"
              >
                Full Name *
              </label>
              <input
                id="full_name"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Farhan Ahmed"
                className="w-full rounded-md border border-[#E4E4E7] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="experience_level"
                className="mb-1.5 block text-xs font-medium text-[#111827]"
              >
                Experience Level
              </label>
              <select
                id="experience_level"
                value={experienceLevel}
                onChange={(e) =>
                  setExperienceLevel(e.target.value as ExperienceLevel)
                }
                className="w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl.value} value={lvl.value}>
                    {lvl.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="current_title"
                className="mb-1.5 block text-xs font-medium text-[#111827]"
              >
                Current Role
              </label>
              <input
                id="current_title"
                type="text"
                value={currentTitle}
                onChange={(e) => setCurrentTitle(e.target.value)}
                placeholder="e.g. Frontend Developer"
                className="w-full rounded-md border border-[#E4E4E7] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="target_role"
                className="mb-1.5 block text-xs font-medium text-[#111827]"
              >
                Target Role *
              </label>
              <input
                id="target_role"
                type="text"
                required
                minLength={2}
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Senior Full-Stack Engineer"
                className="w-full rounded-md border border-[#E4E4E7] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="linkedin_url"
                className="mb-1.5 block text-xs font-medium text-[#111827]"
              >
                LinkedIn Profile URL (optional)
              </label>
              <input
                id="linkedin_url"
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://www.linkedin.com/in/your-handle"
                className="w-full rounded-md border border-[#E4E4E7] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E4E7] pt-4">
            <p className="text-xs text-[#52525B]">
              {extractedSkills.length > 0
                ? `${extractedSkills.length} extracted skills will be saved to your inventory.`
                : "You can also add or import skills anytime in Skill Inventory."}
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-md bg-[#111827] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937] disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              )}
              {submitting ? "Saving Studio..." : "Enter Studio"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
