"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Flame,
  Check,
  ArrowUpRight,
  AlertCircle,
  Loader2,
  FolderGit2,
} from "lucide-react";
import type { DashboardJd } from "@/types/dashboard";
import { cn } from "@/lib/utils";

export function SprintsClient() {
  const router = useRouter();
  const [jds, setJds] = useState<DashboardJd[]>([]);
  const [selectedJdId, setSelectedJdId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/jds", { cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to load sprints.");
      }
      const data = await res.json();
      const loaded: DashboardJd[] = data.jds ?? [];
      setJds(loaded);
      const withSprint = loaded.filter((j) => j.project_id !== null);
      if (withSprint.length > 0) {
        setSelectedJdId((prev) =>
          prev && withSprint.some((j) => j.id === prev)
            ? prev
            : withSprint[0].id
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sprints.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/jds", { cache: "no-store" });
        if (!active) return;
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? "Failed to load sprints.");
        }
        const data = await res.json();
        if (!active) return;
        const loaded: DashboardJd[] = data.jds ?? [];
        setJds(loaded);
        const withSprint = loaded.filter((j) => j.project_id !== null);
        if (withSprint.length > 0) {
          setSelectedJdId((prev) =>
            prev && withSprint.some((j) => j.id === prev)
              ? prev
              : withSprint[0].id
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load sprints."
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

  const sprintJds = jds.filter((j) => j.project_id !== null);
  const activeJd =
    sprintJds.find((j) => j.id === selectedJdId) ?? sprintJds[0] ?? null;

  async function handleToggleMilestone(
    jdId: string,
    milestoneId: string,
    nextCompleted: boolean
  ) {
    setTogglingId(milestoneId);
    try {
      const res = await fetch(`/api/milestones/${milestoneId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_completed: nextCompleted }),
      });
      if (!res.ok) {
        throw new Error("Could not update milestone.");
      }
      const result = await res.json();
      setJds((prev) =>
        prev.map((jd) => {
          if (jd.id !== jdId) return jd;
          const updatedMilestones = jd.milestones.map((m) =>
            m.id === milestoneId ? { ...m, is_completed: nextCompleted } : m
          );
          const completedDays = updatedMilestones.filter(
            (m) => m.is_completed
          ).length;
          const freshGaps: Array<{ status?: string }> | null = Array.isArray(
            result.gaps
          )
            ? result.gaps
            : null;
          return {
            ...jd,
            milestones: updatedMilestones,
            completed_days: completedDays,
            match_score:
              typeof result.updatedMatchScore === "number"
                ? result.updatedMatchScore
                : jd.match_score,
            open_gaps: freshGaps
              ? freshGaps.filter((g) => g.status !== "proven").length
              : result.allCompleted
              ? 0
              : jd.total_gaps,
            proven_gaps: freshGaps
              ? freshGaps.filter((g) => g.status === "proven").length
              : result.allCompleted
              ? jd.total_gaps
              : 0,
          };
        })
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] pb-6">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
            Step 3 · Daily Execution
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#111827]">
            Active 7-Day Sprint
          </h1>
        </div>

        {activeJd && (
          <Link
            href={`/jds/${activeJd.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#111827] hover:border-[#111827]"
          >
            Full JD & AI Mentor
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {loading && (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className="h-20 animate-pulse rounded-xl border border-[#E4E4E7] bg-[#FFFFFF]"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-[#C2410C]/30 bg-[#FFF7ED] p-8 text-center">
          <AlertCircle className="h-6 w-6 text-[#C2410C]" />
          <p className="mt-2 text-sm font-medium text-[#C2410C]">{error}</p>
          <button
            type="button"
            onClick={() => void fetchData()}
            className="mt-4 rounded-lg bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF]"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && sprintJds.length === 0 && (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E4E4E7] bg-[#FFFFFF] px-6 py-16 text-center">
          <Flame className="h-8 w-8 text-[#71717A]" strokeWidth={1.5} />
          <h2 className="mt-3 text-base font-semibold text-[#111827]">
            No active sprint yet
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[#52525B]">
            Open any Target Role and click Generate 7-Day Proof Blueprint to start shipping.
          </p>
          <Link
            href="/roles"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF]"
          >
            Go to Target Roles
          </Link>
        </div>
      )}

      {!loading && !error && activeJd && (
        <div className="mt-6 space-y-6">
          {/* Role Switcher Tabs (if multiple sprints exist) */}
          {sprintJds.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {sprintJds.map((jd) => (
                <button
                  key={jd.id}
                  type="button"
                  onClick={() => setSelectedJdId(jd.id)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                    jd.id === activeJd.id
                      ? "bg-[#111827] text-[#FFFFFF]"
                      : "border border-[#E4E4E7] bg-[#FFFFFF] text-[#52525B] hover:text-[#111827]"
                  )}
                >
                  {jd.company_name} · {jd.completed_days}/{jd.total_days}
                </button>
              ))}
            </div>
          )}

          {/* Sprint Summary Card */}
          <div className="rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                  {activeJd.company_name} · {activeJd.job_title}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-[#111827]">
                  {activeJd.project_title}
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="font-mono text-[10px] uppercase text-[#71717A]">
                    Live Match
                  </p>
                  <p className="font-mono text-xl font-bold text-[#0F766E]">
                    {activeJd.match_score}%
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[10px] uppercase text-[#71717A]">
                    Progress
                  </p>
                  <p className="font-mono text-xl font-bold text-[#1D4ED8]">
                    {activeJd.completed_days}/{activeJd.total_days || 7}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#F4F4F5]">
              <div
                className="h-full rounded-full bg-[#0F766E] transition-all duration-500"
                style={{
                  width: `${
                    activeJd.total_days > 0
                      ? Math.round(
                          (activeJd.completed_days / activeJd.total_days) * 100
                        )
                      : 0
                  }%`,
                }}
              />
            </div>

            {activeJd.total_days > 0 &&
              activeJd.completed_days === activeJd.total_days && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F0FDFA] px-4 py-3 text-xs text-[#0F766E]">
                  <span className="font-medium">
                    All 7 days shipped! Your skill gaps are now marked Proven.
                  </span>
                  <Link
                    href="/projects"
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3 py-1.5 font-medium text-[#FFFFFF]"
                  >
                    <FolderGit2 className="h-3.5 w-3.5" />
                    Add GitHub / Live URL
                  </Link>
                </div>
              )}
          </div>

          {/* Interactive 7-Day Checklist */}
          <div className="space-y-2.5">
            {activeJd.milestones.map((m) => {
              const isBusy = togglingId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    void handleToggleMilestone(
                      activeJd.id,
                      m.id,
                      !m.is_completed
                    )
                  }
                  className={cn(
                    "flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-all",
                    m.is_completed
                      ? "border-[#0F766E]/30 bg-[#F0FDFA]/60"
                      : "border-[#E4E4E7] bg-[#FFFFFF] hover:border-[#111827]/40"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors",
                      m.is_completed
                        ? "border-[#0F766E] bg-[#0F766E] text-[#FFFFFF]"
                        : "border-[#D4D4D8] bg-[#FFFFFF] text-transparent"
                    )}
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#111827]" />
                    ) : (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#F4F4F5] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#52525B]">
                        DAY 0{m.day_number}
                      </span>
                      <p
                        className={cn(
                          "text-sm font-semibold",
                          m.is_completed
                            ? "text-[#0F766E] line-through"
                            : "text-[#111827]"
                        )}
                      >
                        {m.title}
                      </p>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                      {m.task_details}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
