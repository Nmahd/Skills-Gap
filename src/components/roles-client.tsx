"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  ArrowUpRight,
  Trash2,
  AlertCircle,
  FileText,
  Lock,
} from "lucide-react";
import type { DashboardJd } from "@/types/dashboard";
import { NewJdModal } from "@/components/new-jd-modal";
import { formatRelativeDate, cn } from "@/lib/utils";

type RoleFilter = "all" | "active" | "completed";

export function RolesClient() {
  const router = useRouter();
  const [jds, setJds] = useState<DashboardJd[]>([]);
  const [skillsCount, setSkillsCount] = useState<number>(0);
  const [filter, setFilter] = useState<RoleFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [jdsRes, skillsRes] = await Promise.all([
        fetch("/api/jds", { cache: "no-store" }),
        fetch("/api/skills", { cache: "no-store" }),
      ]);
      if (!jdsRes.ok) {
        const body = await jdsRes.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to load target roles.");
      }
      const jdsData = await jdsRes.json();
      const skillsData = skillsRes.ok ? await skillsRes.json() : { skills: [] };
      setJds(jdsData.jds ?? []);
      setSkillsCount((skillsData.skills ?? []).length);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load roles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [jdsRes, skillsRes] = await Promise.all([
          fetch("/api/jds", { cache: "no-store" }),
          fetch("/api/skills", { cache: "no-store" }),
        ]);
        if (!active) return;
        if (!jdsRes.ok) {
          const body = await jdsRes.json().catch(() => ({}));
          throw new Error(body.error ?? "Failed to load target roles.");
        }
        const jdsData = await jdsRes.json();
        const skillsData = skillsRes.ok
          ? await skillsRes.json()
          : { skills: [] };
        if (!active) return;
        setJds(jdsData.jds ?? []);
        setSkillsCount((skillsData.skills ?? []).length);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load roles."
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

  async function handleDeleteJd(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/jds?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setJds((prev) => prev.filter((item) => item.id !== id));
        router.refresh();
      }
    } finally {
      setDeletingId(null);
    }
  }

  const filteredJds = jds.filter((jd) => {
    if (filter === "active") {
      return jd.total_days === 0 || jd.completed_days < jd.total_days;
    }
    if (filter === "completed") {
      return jd.total_days > 0 && jd.completed_days === jd.total_days;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] pb-6">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
            Step 2 · Target Roles
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#111827]">
            Target Job Descriptions
          </h1>
        </div>

        <button
          type="button"
          disabled={!loading && skillsCount === 0}
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {!loading && skillsCount === 0 ? (
            <Lock className="h-3.5 w-3.5" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Add Target Role
        </button>
      </div>

      {/* Filter Pills */}
      {!loading && !error && jds.length > 0 && (
        <div className="mt-5 flex items-center gap-2">
          {(
            [
              { key: "all", label: `All (${jds.length})` },
              {
                key: "active",
                label: `In Progress (${
                  jds.filter(
                    (j) => j.total_days === 0 || j.completed_days < j.total_days
                  ).length
                })`,
              },
              {
                key: "completed",
                label: `Shipped (${
                  jds.filter(
                    (j) => j.total_days > 0 && j.completed_days === j.total_days
                  ).length
                })`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                filter === tab.key
                  ? "bg-[#111827] text-[#FFFFFF]"
                  : "border border-[#E4E4E7] bg-[#FFFFFF] text-[#52525B] hover:text-[#111827]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {[1, 2].map((s) => (
            <div
              key={s}
              className="h-44 animate-pulse rounded-xl border border-[#E4E4E7] bg-[#FFFFFF]"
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

      {!loading && !error && jds.length === 0 && (
        <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E4E4E7] bg-[#FFFFFF] px-6 py-16 text-center">
          <FileText className="h-8 w-8 text-[#71717A]" strokeWidth={1.5} />
          <h2 className="mt-3 text-base font-semibold text-[#111827]">
            No target roles added yet
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[#52525B]">
            Paste a job description to spot missing skills and generate a 7-day proof sprint.
          </p>
          <button
            type="button"
            disabled={skillsCount === 0}
            onClick={() => setModalOpen(true)}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF] disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Add Target Role
          </button>
        </div>
      )}

      {!loading && !error && filteredJds.length > 0 && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {filteredJds.map((jd) => {
            const progressPct =
              jd.total_days > 0
                ? Math.round((jd.completed_days / jd.total_days) * 100)
                : 0;
            return (
              <div
                key={jd.id}
                className="group flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-5 transition-colors hover:border-[#111827]/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                        {jd.company_name}
                      </span>
                      <h3 className="mt-0.5 text-base font-semibold text-[#111827]">
                        <Link
                          href={`/jds/${jd.id}`}
                          className="hover:underline underline-offset-4"
                        >
                          {jd.job_title}
                        </Link>
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-[#F0FDFA] px-2 py-0.5 font-mono text-xs font-semibold text-[#0F766E]">
                        {jd.analyzed_at ? `${jd.match_score}%` : "Pending"}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteJd(jd.id)}
                        disabled={deletingId === jd.id}
                        aria-label={`Delete ${jd.job_title}`}
                        className="rounded p-1 text-[#71717A] opacity-60 transition-opacity hover:bg-[#FFF7ED] hover:text-[#C2410C] group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2 text-xs">
                    <span className="rounded bg-[#FFF7ED] px-2 py-0.5 font-mono text-[#C2410C]">
                      {jd.open_gaps} open gaps
                    </span>
                    {jd.proven_gaps > 0 && (
                      <span className="rounded bg-[#F0FDFA] px-2 py-0.5 font-mono text-[#0F766E]">
                        {jd.proven_gaps} proven
                      </span>
                    )}
                    <span className="ml-auto font-mono text-[11px] text-[#71717A]">
                      {formatRelativeDate(jd.created_at)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 border-t border-[#E4E4E7] pt-4">
                  {jd.project_id ? (
                    <div>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="truncate font-medium text-[#111827]">
                          {jd.project_title}
                        </span>
                        <span className="ml-2 shrink-0 font-mono text-[#1D4ED8]">
                          Day {jd.completed_days}/{jd.total_days}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFF6FF]">
                        <div
                          className="h-full rounded-full bg-[#1D4ED8] transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#71717A]">
                      Sprint not generated yet.
                    </p>
                  )}

                  <div className="mt-4 flex items-center justify-between">
                    {jd.project_id ? (
                      <Link
                        href="/sprints"
                        className="text-xs font-medium text-[#1D4ED8] hover:underline"
                      >
                        Open Sprint
                      </Link>
                    ) : (
                      <span />
                    )}
                    <Link
                      href={`/jds/${jd.id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#111827] hover:text-[#1D4ED8]"
                    >
                      Workspace
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <NewJdModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
