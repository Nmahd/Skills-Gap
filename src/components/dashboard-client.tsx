"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  ArrowRight,
  AlertCircle,
  Lock,
  Flame,
  Target,
  Layers,
  FolderGit2,
  CheckCircle2,
} from "lucide-react";
import type { DashboardJd } from "@/types/dashboard";
import { DashboardCharts } from "@/components/dashboard-charts";
import { NewJdModal } from "@/components/new-jd-modal";

export function DashboardClient() {
  const [jds, setJds] = useState<DashboardJd[]>([]);
  const [skillsCount, setSkillsCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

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
        throw new Error(body.error ?? "Failed to load dashboard data.");
      }
      const jdsData = await jdsRes.json();
      const skillsData = skillsRes.ok ? await skillsRes.json() : { skills: [] };
      setJds(jdsData.jds ?? []);
      setSkillsCount((skillsData.skills ?? []).length);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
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
          throw new Error(body.error ?? "Failed to load dashboard data.");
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
            err instanceof Error ? err.message : "Failed to load dashboard."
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

  // Derived metrics
  const analyzedJds = jds.filter((j) => j.analyzed_at !== null);
  const avgMatch =
    analyzedJds.length > 0
      ? Math.round(
          analyzedJds.reduce((sum, j) => sum + j.match_score, 0) /
            analyzedJds.length
        )
      : 0;

  // Determine the single highest-priority "Next Best Action"
  const activeSprintJd =
    jds.find((j) => j.project_id && j.completed_days < (j.total_days || 7)) ??
    null;
  const nextMilestone = activeSprintJd?.milestones.find((m) => !m.is_completed) ?? null;
  const unanalyzedJd = jds.find((j) => j.analyzed_at === null) ?? null;
  const needsSprintJd =
    jds.find((j) => j.analyzed_at !== null && !j.project_id) ?? null;

  function renderNextActionHero() {
    if (skillsCount === 0) {
      return {
        stepLabel: "Step 1 of 4 · Setup",
        title: "Add your baseline skills",
        subtitle: "Upload your CV or add skills so we can calculate accurate role gaps.",
        ctaLabel: "Add Skills",
        href: "/skills",
        icon: Layers,
        accent: "bg-[#C2410C]",
      };
    }
    if (jds.length === 0) {
      return {
        stepLabel: "Step 2 of 4 · Target",
        title: "Analyze your first target role",
        subtitle: "Paste a job description to see your match score and missing skills.",
        ctaLabel: "Add Target Role",
        onClick: () => setModalOpen(true),
        icon: Target,
        accent: "bg-[#111827]",
      };
    }
    if (unanalyzedJd) {
      return {
        stepLabel: "Step 2 of 4 · Analyze",
        title: `Run Skill Diff for ${unanalyzedJd.job_title}`,
        subtitle: `${unanalyzedJd.company_name} is saved and ready for instant gap analysis.`,
        ctaLabel: "Run Analysis",
        href: `/jds/${unanalyzedJd.id}`,
        icon: Target,
        accent: "bg-[#1D4ED8]",
      };
    }
    if (needsSprintJd) {
      return {
        stepLabel: "Step 3 of 4 · Plan",
        title: `Generate 7-day sprint for ${needsSprintJd.job_title}`,
        subtitle: `Close ${needsSprintJd.open_gaps} open skill gaps with one portfolio project.`,
        ctaLabel: "Generate Sprint",
        href: `/jds/${needsSprintJd.id}`,
        icon: Flame,
        accent: "bg-[#1D4ED8]",
      };
    }
    if (activeSprintJd) {
      const dayNum = nextMilestone?.day_number ?? activeSprintJd.completed_days + 1;
      return {
        stepLabel: `Step 3 of 4 · Day ${dayNum} of ${activeSprintJd.total_days || 7}`,
        title: nextMilestone?.title ?? activeSprintJd.project_title ?? "Continue active sprint",
        subtitle: `${activeSprintJd.company_name} · ${activeSprintJd.job_title} (${activeSprintJd.match_score}% match)`,
        ctaLabel: `Start Day ${dayNum}`,
        href: "/sprints",
        secondaryHref: `/jds/${activeSprintJd.id}`,
        secondaryLabel: "JD Workspace",
        icon: Flame,
        accent: "bg-[#1D4ED8]",
      };
    }
    return {
      stepLabel: "Step 4 of 4 · Portfolio",
      title: "All active sprints shipped",
      subtitle: "Add your GitHub & Live URLs in Proof Portfolio or target a new role.",
      ctaLabel: "Open Portfolio",
      href: "/projects",
      icon: FolderGit2,
      accent: "bg-[#0F766E]",
    };
  }

  const nextAction = renderNextActionHero();
  const NextIcon = nextAction.icon;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      {/* Minimal Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
            Overview
          </h1>
          <p className="mt-0.5 text-sm text-[#71717A]">
            Your readiness, active sprint, and target roles at a glance.
          </p>
        </div>

        <button
          type="button"
          disabled={!loading && skillsCount === 0}
          onClick={() => setModalOpen(true)}
          title={
            skillsCount === 0
              ? "Add at least 1 skill first"
              : "Add Target Role"
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {!loading && skillsCount === 0 ? (
            <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
          ) : (
            <Plus className="h-4 w-4" strokeWidth={1.75} />
          )}
          Add Target Role
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="space-y-4">
          <div className="h-28 animate-pulse rounded-xl border border-[#E4E4E7] bg-[#FFFFFF]" />
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="h-64 animate-pulse rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] lg:col-span-5" />
            <div className="h-64 animate-pulse rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] lg:col-span-7" />
          </div>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#C2410C]/30 bg-[#FFF7ED] p-8 text-center">
          <AlertCircle className="h-6 w-6 text-[#C2410C]" strokeWidth={1.5} />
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

      {/* Main Content */}
      {!loading && !error && (
        <div className="space-y-6">
          {/* Row 1: Single Focus "Next Best Action" Hero */}
          <section className="flex flex-col justify-between gap-4 rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#FFFFFF] ${nextAction.accent}`}
              >
                <NextIcon className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                  {nextAction.stepLabel}
                </span>
                <h2 className="mt-0.5 truncate text-base font-semibold text-[#111827]">
                  {nextAction.title}
                </h2>
                <p className="mt-0.5 text-xs text-[#52525B]">
                  {nextAction.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {nextAction.secondaryHref && (
                <Link
                  href={nextAction.secondaryHref}
                  className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#52525B] transition-colors hover:border-[#111827] hover:text-[#111827]"
                >
                  {nextAction.secondaryLabel}
                </Link>
              )}
              {nextAction.href ? (
                <Link
                  href={nextAction.href}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937]"
                >
                  {nextAction.ctaLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={nextAction.onClick}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937]"
                >
                  {nextAction.ctaLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </section>

          {/* Row 2: Visual Analytics Graphs */}
          <DashboardCharts jds={jds} avgMatch={avgMatch} />

          {/* Row 3: Compact Target Roles List (Stripe-style table) */}
          <section className="rounded-xl border border-[#E4E4E7] bg-[#FFFFFF]">
            <div className="flex items-center justify-between border-b border-[#E4E4E7] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#111827]">
                Target Roles
              </h2>
              <Link
                href="/roles"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#52525B] hover:text-[#111827]"
              >
                Manage all ({jds.length})
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {jds.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm font-medium text-[#111827]">
                  No target roles yet
                </p>
                <p className="mt-1 text-xs text-[#71717A]">
                  Paste a job description to see your skill gap chart.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E4E4E7]">
                {jds.slice(0, 4).map((jd) => {
                  const sprintPct =
                    jd.total_days > 0
                      ? Math.round((jd.completed_days / jd.total_days) * 100)
                      : 0;
                  const done = jd.total_days > 0 && jd.completed_days === jd.total_days;

                  return (
                    <Link
                      key={jd.id}
                      href={`/jds/${jd.id}`}
                      className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[#FAF9F6]"
                    >
                      <div className="min-w-[180px] flex-1">
                        <p className="text-sm font-semibold text-[#111827]">
                          {jd.job_title}
                        </p>
                        <p className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                          {jd.company_name}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        {/* Match pill */}
                        <span className="w-20 text-right font-mono text-xs font-semibold text-[#0F766E]">
                          {jd.analyzed_at ? `${jd.match_score}% match` : "Pending"}
                        </span>

                        {/* Gaps */}
                        <span className="hidden w-20 text-right font-mono text-xs text-[#C2410C] sm:inline-block">
                          {jd.open_gaps} gaps
                        </span>

                        {/* Mini sprint progress */}
                        <div className="hidden w-28 items-center gap-2 md:flex">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F4F4F5]">
                            <div
                              className={`h-full rounded-full ${
                                done ? "bg-[#0F766E]" : "bg-[#1D4ED8]"
                              }`}
                              style={{ width: `${sprintPct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-[#52525B]">
                            {jd.completed_days}/{jd.total_days || 7}
                          </span>
                        </div>

                        {done ? (
                          <CheckCircle2 className="h-4 w-4 text-[#0F766E]" />
                        ) : (
                          <ArrowRight className="h-4 w-4 text-[#71717A]" />
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      <NewJdModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
