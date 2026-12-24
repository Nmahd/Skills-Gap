"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Loader2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Check,
  GraduationCap,
  Briefcase,
  Plus,
  X,
} from "lucide-react";
import {
  SkillImportPanel,
  type ExtractedSkillDraft,
} from "@/components/skill-import-panel";
import { SkillGapLogo } from "@/components/skillgap-logo";
import {
  SKILL_CATEGORIES,
  type EducationItem,
  type ExperienceItem,
  type ExperienceLevel,
  type SkillCategory,
} from "@/types/database";
import { cn } from "@/lib/utils";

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

const STEPS = [
  { num: 1 as const, label: "Import Resume / GitHub" },
  { num: 2 as const, label: "Review Baseline" },
  { num: 3 as const, label: "Confirm Profile" },
];

export function OnboardingClient({ userEmail }: OnboardingClientProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [fullName, setFullName] = useState("");
  const [currentTitle, setCurrentTitle] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [experienceLevel, setExperienceLevel] =
    useState<ExperienceLevel>("mid");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [resumeSummary, setResumeSummary] = useState("");
  const [education, setEducation] = useState<EducationItem[]>([]);
  const [experience, setExperience] = useState<ExperienceItem[]>([]);
  const [extractedSkills, setExtractedSkills] = useState<ExtractedSkillDraft[]>(
    []
  );

  // Manual skill addition in Step 2
  const [manualSkill, setManualSkill] = useState("");
  const [manualCategory, setManualCategory] =
    useState<SkillCategory>("General");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleAddManualSkill() {
    const trimmed = manualSkill.trim();
    if (!trimmed) return;
    if (
      extractedSkills.some(
        (s) => s.skill_name.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setManualSkill("");
      return;
    }
    setExtractedSkills((prev) => [
      { skill_name: trimmed, category: manualCategory, proficiency: 3 },
      ...prev,
    ]);
    setManualSkill("");
  }

  async function handleCompleteOnboarding(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    if (extractedSkills.length === 0) {
      setError("Add at least one skill in Step 2 before entering the studio.");
      setStep(2);
      return;
    }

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
          resume_summary: resumeSummary.trim() || null,
          education,
          experience,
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
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SkillGapLogo size="md" />
            <span className="text-xs text-[#52525B]">
              · Onboarding ({userEmail ?? "New Account"})
            </span>
          </div>
        </div>

        {/* Strict 1 -> 2 -> 3 Stepper Bar */}
        <div className="mb-8 grid grid-cols-3 gap-2 rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-2">
          {STEPS.map((item) => {
            const done = step > item.num;
            const active = step === item.num;
            return (
              <div
                key={item.num}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                  active
                    ? "bg-[#101828] text-[#FAF9F6]"
                    : done
                    ? "bg-[#F0FDFA] text-[#0F766E]"
                    : "text-[#52525B]"
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                    active
                      ? "bg-[#C2410C] text-[#FAF9F6]"
                      : done
                      ? "bg-[#0F766E] text-[#FAF9F6]"
                      : "border border-[#E4E4E7] bg-[#FAF9F6] text-[#52525B]"
                  )}
                >
                  {done ? <Check className="h-3 w-3" strokeWidth={2.5} /> : item.num}
                </span>
                <span className="truncate">{item.label}</span>
              </div>
            );
          })}
        </div>

        {/* STEP 1: Import Resume / LinkedIn / GitHub */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
                Step 1 · Import your career baseline
              </h1>
              <p className="mt-1 text-sm text-[#52525B]">
                Upload your Resume or LinkedIn PDF (or paste your GitHub link)
                to automatically extract your education, experience, and skills.
              </p>
            </div>

            <SkillImportPanel
              mode="onboarding"
              onExtracted={(result) => {
                setExtractedSkills(result.skills);
                if (result.suggested_full_name) {
                  setFullName(result.suggested_full_name);
                }
                if (result.suggested_current_role) {
                  setCurrentTitle(result.suggested_current_role);
                  if (!targetRole.trim()) {
                    setTargetRole(result.suggested_current_role);
                  }
                }
                if (result.resume_summary) {
                  setResumeSummary(result.resume_summary);
                }
                if (result.education.length > 0) {
                  setEducation(result.education);
                }
                if (result.experience.length > 0) {
                  setExperience(result.experience);
                }
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-xs font-medium text-[#52525B] underline underline-offset-4 hover:text-[#111827]"
              >
                No resume handy? Add skills manually →
              </button>

              <button
                type="button"
                disabled={extractedSkills.length === 0}
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 rounded-md bg-[#111827] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Continue to Step 2
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Review Education, Experience & Skills (Min 1 Skill Required) */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
                Step 2 · Review your Education, Experience & Skills
              </h1>
              <p className="mt-1 text-sm text-[#52525B]">
                Gap Analysis evaluates your degree, work history, and skills
                together. Add at least 1 skill to unlock Step 3.
              </p>
            </div>

            {education.length > 0 && (
              <div className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                  <GraduationCap className="h-4 w-4 text-[#0F766E]" />
                  Education ({education.length})
                </div>
                <div className="space-y-2">
                  {education.map((edu, idx) => (
                    <div
                      key={`${edu.degree}-${idx}`}
                      className="rounded-md border border-[#E4E4E7] bg-[#FAF9F6] px-3.5 py-2.5 text-xs"
                    >
                      <p className="font-semibold text-[#111827]">{edu.degree}</p>
                      <p className="text-[#52525B]">
                        {edu.institution} {edu.year ? `· ${edu.year}` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {experience.length > 0 && (
              <div className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                  <Briefcase className="h-4 w-4 text-[#1D4ED8]" />
                  Work Experience ({experience.length})
                </div>
                <div className="space-y-2">
                  {experience.map((exp, idx) => (
                    <div
                      key={`${exp.role}-${idx}`}
                      className="rounded-md border border-[#E4E4E7] bg-[#FAF9F6] px-3.5 py-2.5 text-xs"
                    >
                      <p className="font-semibold text-[#111827]">
                        {exp.role}{" "}
                        {exp.company ? (
                          <span className="font-normal text-[#52525B]">
                            at {exp.company}
                          </span>
                        ) : null}
                      </p>
                      {exp.duration && (
                        <p className="text-[11px] text-[#52525B]">
                          {exp.duration}
                        </p>
                      )}
                      {exp.highlight && (
                        <p className="mt-1 text-[#52525B]">{exp.highlight}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Skills Review + Quick Manual Add */}
            <div className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                  Skills ({extractedSkills.length})
                </span>
                {extractedSkills.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExtractedSkills([])}
                    className="text-xs font-medium text-[#C2410C] hover:underline"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div className="mb-4 flex flex-wrap gap-2">
                <input
                  type="text"
                  value={manualSkill}
                  onChange={(e) => setManualSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddManualSkill();
                    }
                  }}
                  placeholder="Add a skill manually (e.g. TypeScript, Excel)"
                  className="min-w-[200px] flex-1 rounded-md border border-[#E4E4E7] px-3 py-1.5 text-xs text-[#111827] focus:border-[#111827] focus:outline-none"
                />
                <select
                  value={manualCategory}
                  onChange={(e) =>
                    setManualCategory(e.target.value as SkillCategory)
                  }
                  className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#111827]"
                >
                  {SKILL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddManualSkill}
                  className="inline-flex items-center gap-1 rounded-md bg-[#111827] px-3 py-1.5 text-xs font-medium text-[#FFFFFF]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>

              {extractedSkills.length === 0 ? (
                <p className="rounded-md border border-dashed border-[#E4E4E7] bg-[#FAF9F6] py-6 text-center text-xs text-[#52525B]">
                  Add at least 1 skill above (or go back to Step 1 to upload
                  your PDF) to continue.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {extractedSkills.map((skill) => (
                    <span
                      key={skill.skill_name}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#0F766E]/25 bg-[#F0FDFA] px-3 py-1 text-xs font-medium text-[#0F766E]"
                    >
                      {skill.skill_name}
                      <span className="text-[10px] opacity-75">
                        L{skill.proficiency}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setExtractedSkills((prev) =>
                            prev.filter((s) => s.skill_name !== skill.skill_name)
                          )
                        }
                        aria-label={`Remove ${skill.skill_name}`}
                        className="rounded-full p-0.5 hover:bg-[#0F766E]/15"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#111827]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Step 1
              </button>

              <button
                type="button"
                disabled={extractedSkills.length === 0}
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 rounded-md bg-[#111827] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Continue to Step 3
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Confirm Profile & Target Role */}
        {step === 3 && (
          <form
            onSubmit={handleCompleteOnboarding}
            className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-6"
          >
            <div className="mb-4 border-b border-[#E4E4E7] pb-3">
              <h1 className="text-xl font-bold tracking-tight text-[#111827]">
                Step 3 · Confirm your profile & target role
              </h1>
              <p className="mt-1 text-xs text-[#52525B]">
                Final step — we&apos;ll save your profile and{" "}
                {extractedSkills.length} verified skills to your workspace.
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
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#111827]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Step 2
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-md bg-[#C2410C] px-5 py-2.5 text-sm font-semibold text-[#FAF9F6] transition-colors hover:bg-[#9A3412] disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                )}
                {submitting ? "Saving Studio..." : "Finish & Enter Studio"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
