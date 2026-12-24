"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, AlertCircle, Loader2, Layers } from "lucide-react";
import {
  SKILL_CATEGORIES,
  type SkillCategory,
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<"All" | SkillCategory>(
    "All"
  );

  // Add Skill Form
  const [skillName, setSkillName] = useState("");
  const [category, setCategory] = useState<SkillCategory>("Frontend");
  const [proficiency, setProficiency] = useState<number>(3);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchSkills = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/skills", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to load skills.");
      }
      setSkills(data.skills ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load skills.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/skills", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          throw new Error(data.error ?? "Failed to load skills.");
        }
        setSkills(data.skills ?? []);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load skills.");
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
        setSkills((prev) =>
          prev.map((s) => (s.id === id ? data.skill : s))
        );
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

  const filteredSkills =
    activeCategory === "All"
      ? skills
      : skills.filter((s) => s.category === activeCategory);

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="border-b border-[#E4E4E7] pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[#52525B]">
          Skill Inventory
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#111827]">
          Verified Baseline Skills
        </h1>
        <p className="mt-1 text-sm text-[#52525B]">
          Every Gap Analysis compares target job descriptions directly against
          this inventory.
        </p>
      </div>

      {/* Auto-Import from Resume / LinkedIn */}
      <div className="mt-6">
        <SkillImportPanel
          mode="skills"
          onBulkSaved={() => void fetchSkills()}
        />
      </div>

      {/* Add Skill Card */}
      <form
        onSubmit={handleAddSkill}
        className="mt-6 rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5"
      >
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="skill_name"
              className="mb-1.5 block text-xs font-medium text-[#111827]"
            >
              Skill Name
            </label>
            <input
              id="skill_name"
              type="text"
              required
              maxLength={80}
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="e.g. TypeScript, PostgreSQL, Docker, Figma"
              className="w-full rounded-md border border-[#E4E4E7] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="skill_category"
              className="mb-1.5 block text-xs font-medium text-[#111827]"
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
              className="mb-1.5 block text-xs font-medium text-[#111827]"
            >
              Level ({proficiency}/5)
            </label>
            <select
              id="skill_proficiency"
              value={proficiency}
              onChange={(e) => setProficiency(Number(e.target.value))}
              className="w-full rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-2 font-mono text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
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
          <div className="mt-3 flex items-center gap-2 text-xs text-[#C2410C]">
            <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
            {formError}
          </div>
        )}
      </form>

      {/* Category Filter Tabs */}
      <div className="mt-6 flex flex-wrap items-center gap-1.5 border-b border-[#E4E4E7] pb-3">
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
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                activeCategory === tab
                  ? "bg-[#111827] text-[#FFFFFF]"
                  : "border border-[#E4E4E7] bg-[#FFFFFF] text-[#52525B] hover:text-[#111827]"
              )}
            >
              {tab}{" "}
              <span className="ml-1 font-mono opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Skills List */}
      <div className="mt-6">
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
              onClick={() => void fetchSkills()}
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
              Add your core technologies above to establish your baseline.
            </p>
          </div>
        )}

        {!loading && !error && filteredSkills.length > 0 && (
          <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#FFFFFF]">
            {filteredSkills.map((skill) => (
              <div
                key={skill.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-[#111827]">
                    {skill.skill_name}
                  </span>
                  <span className="rounded border border-[#E4E4E7] bg-[#FAF9F6] px-2 py-0.5 font-mono text-[11px] text-[#52525B]">
                    {skill.category}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  {/* Tactile 1-5 proficiency selector */}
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
                          "h-6 w-6 rounded font-mono text-xs font-medium transition-colors",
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
