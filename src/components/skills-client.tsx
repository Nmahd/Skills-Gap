"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  AlertCircle,
  Loader2,
  Layers,
  Upload,
  GraduationCap,
  Briefcase,
  Search,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  SKILL_CATEGORIES,
  type SkillCategory,
  type UserProfile,
  type UserSkill,
} from "@/types/database";
import { SkillImportPanel } from "@/components/skill-import-panel";
import { cn } from "@/lib/utils";

const PROFICIENCY_LABELS: Record<number, string> = {
  1: "Exposure",
  2: "Working",
  3: "Proficient",
  4: "Advanced",
  5: "Expert",
};

export function SkillsClient() {
  const [skills, setSkills] = useState<UserSkill[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<"All" | SkillCategory>(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [importerOpen, setImporterOpen] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  // Add Skill Form
  const [skillName, setSkillName] = useState("");
  const [category, setCategory] = useState<SkillCategory>("Frontend");
  const [proficiency, setProficiency] = useState<number>(3);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [skillsRes, profileRes] = await Promise.all([
        fetch("/api/skills", { cache: "no-store" }),
        fetch("/api/onboarding", { cache: "no-store" }),
      ]);
      const skillsData = await skillsRes.json().catch(() => ({}));
      if (!skillsRes.ok) {
        throw new Error(skillsData.error ?? "Failed to load skills.");
      }
      const profileData = profileRes.ok
        ? await profileRes.json().catch(() => ({}))
        : { profile: null };
      setSkills(skillsData.skills ?? []);
      setProfile(profileData.profile ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [skillsRes, profileRes] = await Promise.all([
          fetch("/api/skills", { cache: "no-store" }),
          fetch("/api/onboarding", { cache: "no-store" }),
        ]);
        const skillsData = await skillsRes.json().catch(() => ({}));
        if (!active) return;
        if (!skillsRes.ok) {
          throw new Error(skillsData.error ?? "Failed to load skills.");
        }
        const profileData = profileRes.ok
          ? await profileRes.json().catch(() => ({}))
          : { profile: null };
        if (!active) return;
        setSkills(skillsData.skills ?? []);
        setProfile(profileData.profile ?? null);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load profile."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleAddSkill(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!skillName.trim()) return;
    setFormError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skill_name: skillName.trim(),
          category,
          proficiency,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to add skill.");
      }
      setSkills((prev) => [data.skill, ...prev]);
      setSkillName("");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not add skill.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateProficiency(id: string, nextLevel: number) {
    setBusyId(id);
    try {
      const res = await fetch("/api/skills", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, proficiency: nextLevel }),
      });
      if (res.ok) {
        const data = await res.json();
        setSkills((prev) => prev.map((s) => (s.id === id ? data.skill : s)));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/skills?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSkills((prev) => prev.filter((s) => s.id !== id));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleClearAll() {
    setClearingAll(true);
    try {
      const res = await fetch("/api/skills?all=true", { method: "DELETE" });
      if (res.ok) {
        setSkills([]);
        setConfirmClearAll(false);
      }
    } finally {
      setClearingAll(false);
    }
  }

  const filteredSkills = skills.filter((s) => {
    const matchesCat =
      activeCategory === "All" || s.category === activeCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      s.skill_name.toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchesCat && matchesSearch;
  });

  const education = Array.isArray(profile?.education) ? profile.education : [];
  const experience = Array.isArray(profile?.experience)
    ? profile.experience
    : [];

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E7] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
            Career Baseline
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#111827]">
            My Profile & Skills
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Gap Analysis evaluates your education, work experience, and verified
            skills together.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setImporterOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-md bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937]"
        >
          <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
          Import / Update Resume
          {importerOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Collapsible Resume / GitHub Importer */}
      {importerOpen && (
        <div className="mt-6">
          <SkillImportPanel
            mode="skills"
            onBulkSaved={() => {
              void fetchAll();
            }}
          />
        </div>
      )}

      {/* Holistic Career Profile Overview (Education + Experience) */}
      {!loading && profile && (
        <section className="mt-6 rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                {profile.full_name}
              </h2>
              <p className="text-xs text-[#52525B]">
                {profile.current_title || "Builder"} → Targeting{" "}
                <span className="font-semibold text-[#111827]">
                  {profile.target_role}
                </span>
              </p>
            </div>
            <span className="rounded-full border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium uppercase text-[#52525B]">
              {profile.experience_level}
            </span>
          </div>

          {profile.resume_summary && (
            <p className="mt-3 text-xs leading-relaxed text-[#52525B]">
              {profile.resume_summary}
            </p>
          )}

          {(education.length > 0 || experience.length > 0) && (
            <div className="mt-4 grid gap-4 border-t border-[#E4E4E7] pt-4 md:grid-cols-2">
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                  <GraduationCap className="h-3.5 w-3.5 text-[#0F766E]" />
                  Education
                </p>
                {education.length === 0 ? (
                  <p className="text-xs text-[#52525B]">
                    Upload your Resume PDF above to auto-populate education.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {education.map((edu, idx) => (
                      <div
                        key={`${edu.degree}-${idx}`}
                        className="rounded-md bg-[#FAF9F6] px-3 py-2 text-xs"
                      >
                        <p className="font-medium text-[#111827]">
                          {edu.degree}
                        </p>
                        <p className="text-[11px] text-[#52525B]">
                          {edu.institution} {edu.year ? `· ${edu.year}` : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                  <Briefcase className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  Work Experience
                </p>
                {experience.length === 0 ? (
                  <p className="text-xs text-[#52525B]">
                    Upload your Resume PDF above to auto-populate experience.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {experience.slice(0, 3).map((exp, idx) => (
                      <div
                        key={`${exp.role}-${idx}`}
                        className="rounded-md bg-[#FAF9F6] px-3 py-2 text-xs"
                      >
                        <p className="font-medium text-[#111827]">
                          {exp.role}{" "}
                          {exp.company && (
                            <span className="font-normal text-[#52525B]">
                              @ {exp.company}
                            </span>
                          )}
                        </p>
                        {exp.duration && (
                          <p className="text-[11px] text-[#52525B]">
                            {exp.duration}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Quick Add Skill Card */}
      <form
        onSubmit={handleAddSkill}
        className="mt-6 rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-4"
      >
        <div className="grid gap-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="skill_name"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Add Skill Manually
            </label>
            <input
              id="skill_name"
              type="text"
              required
              maxLength={80}
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="e.g. TypeScript, PostgreSQL, Excel, Figma"
              className="w-full rounded-md border border-[#E4E4E7] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="skill_category"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Category
            </label>
            <select
              id="skill_category"
              value={category}
              onChange={(e) => setCategory(e.target.value as SkillCategory)}
              className="w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
            >
              {SKILL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="skill_proficiency"
              className="mb-1 block text-xs font-medium text-[#111827]"
            >
              Level ({proficiency}/5)
            </label>
            <select
              id="skill_proficiency"
              value={proficiency}
              onChange={(e) => setProficiency(Number(e.target.value))}
              className="w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
            >
              {[1, 2, 3, 4, 5].map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl} · {PROFICIENCY_LABELS[lvl]}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-1.5 rounded-md bg-[#111827] px-4 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937] disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" strokeWidth={1.5} />
              )}
              Add
            </button>
          </div>
        </div>

        {formError && (
          <div className="mt-2.5 flex items-center gap-2 text-xs text-[#C2410C]">
            <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
            {formError}
          </div>
        )}
      </form>

      {/* Filter Bar + Search + Safe Clear All */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["All", ...SKILL_CATEGORIES] as const).map((tab) => {
            const count =
              tab === "All"
                ? skills.length
                : skills.filter((s) => s.category === tab).length;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveCategory(tab)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  activeCategory === tab
                    ? "bg-[#111827] text-[#FFFFFF]"
                    : "border border-[#E4E4E7] bg-[#FFFFFF] text-[#52525B] hover:text-[#111827]"
                )}
              >
                {tab} <span className="ml-0.5 opacity-75">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter skills..."
              className="w-40 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] py-1 pr-2.5 pl-8 text-xs text-[#111827] focus:border-[#111827] focus:outline-none"
            />
          </div>

          {skills.length > 0 &&
            (confirmClearAll ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={clearingAll}
                  onClick={() => void handleClearAll()}
                  className="inline-flex items-center gap-1 rounded-md bg-[#C2410C] px-2.5 py-1 text-xs font-medium text-[#FFFFFF] hover:bg-[#9A3412] disabled:opacity-50"
                >
                  {clearingAll && <Loader2 className="h-3 w-3 animate-spin" />}
                  Confirm ({skills.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-2 py-1 text-xs text-[#52525B]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1 rounded-md border border-[#C2410C]/30 bg-[#FFF7ED] px-2.5 py-1 text-xs font-medium text-[#C2410C] transition-colors hover:bg-[#C2410C] hover:text-[#FFFFFF]"
              >
                <Trash2 className="h-3 w-3" />
                Clear All
              </button>
            ))}
        </div>
      </div>

      {/* Skills List */}
      <div className="mt-5">
        {loading && (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-lg border border-[#E4E4E7] bg-[#FFFFFF]"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-lg border border-[#C2410C]/30 bg-[#FFF7ED] p-6 text-center">
            <p className="text-sm font-medium text-[#C2410C]">{error}</p>
            <button
              type="button"
              onClick={() => void fetchAll()}
              className="mt-3 rounded-md bg-[#111827] px-4 py-1.5 text-xs font-medium text-[#FFFFFF]"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && filteredSkills.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E4E4E7] bg-[#FFFFFF] py-14 text-center">
            <Layers className="h-7 w-7 text-[#52525B]" strokeWidth={1.5} />
            <p className="mt-2 text-sm font-medium text-[#111827]">
              No skills in {activeCategory}
            </p>
            <p className="mt-1 text-xs text-[#52525B]">
              Click “Import / Update Resume” above or add your skills manually.
            </p>
          </div>
        )}

        {!loading && !error && filteredSkills.length > 0 && (
          <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#FFFFFF]">
            {filteredSkills.map((skill) => (
              <div
                key={skill.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-3"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-[#111827]">
                    {skill.skill_name}
                  </span>
                  <span className="rounded border border-[#E4E4E7] bg-[#FAF9F6] px-2 py-0.5 text-[11px] text-[#52525B]">
                    {skill.category}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <div
                    className="flex items-center gap-1"
                    role="group"
                    aria-label={`Proficiency for ${skill.skill_name}`}
                  >
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        disabled={busyId === skill.id}
                        onClick={() =>
                          void handleUpdateProficiency(skill.id, lvl)
                        }
                        title={`${lvl}/5 — ${PROFICIENCY_LABELS[lvl]}`}
                        className={cn(
                          "h-6 w-6 rounded text-xs font-medium transition-colors",
                          lvl <= skill.proficiency
                            ? "border border-[#0F766E]/30 bg-[#F0FDFA] text-[#0F766E]"
                            : "border border-[#E4E4E7] bg-[#FAF9F6] text-[#52525B] hover:border-[#111827]"
                        )}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={busyId === skill.id}
                    onClick={() => void handleDelete(skill.id)}
                    aria-label={`Delete ${skill.skill_name}`}
                    className="rounded p-1.5 text-[#52525B] hover:bg-[#FFF7ED] hover:text-[#C2410C] disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
