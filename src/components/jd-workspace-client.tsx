"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Target,
  Hammer,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Check,
  FileText,
} from "lucide-react";
import type {
  ChatMessage,
  JobDescription,
  PortfolioProject,
  ProjectMilestone,
  SkillGap,
} from "@/types/database";
import { MentorDrawer } from "@/components/mentor-drawer";
import { cn } from "@/lib/utils";

interface JdWorkspaceClientProps {
  jdId: string;
}

const PRIORITY_META: Record<
  SkillGap["priority"],
  { label: string; className: string }
> = {
  critical: {
    label: "CRITICAL",
    className: "border-[#C2410C]/30 bg-[#FFF7ED] text-[#C2410C]",
  },
  important: {
    label: "IMPORTANT",
    className: "border-[#1D4ED8]/25 bg-[#EFF6FF] text-[#1D4ED8]",
  },
  nice_to_have: {
    label: "BONUS",
    className: "border-[#E4E4E7] bg-[#FAF9F6] text-[#52525B]",
  },
};

export function JdWorkspaceClient({ jdId }: JdWorkspaceClientProps) {
  const [jd, setJd] = useState<JobDescription | null>(null);
  const [gaps, setGaps] = useState<SkillGap[]>([]);
  const [project, setProject] = useState<PortfolioProject | null>(null);
  const [milestones, setMilestones] = useState<ProjectMilestone[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [userSkillsCount, setUserSkillsCount] = useState<number>(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"diff" | "sprint" | "interview">(
    "diff"
  );
  const [showOverview, setShowOverview] = useState(false);
  const [expandedDay, setExpandedDay] = useState<number | null>(null);
  const [openQaIdx, setOpenQaIdx] = useState<number | null>(null);
  const [showRawJd, setShowRawJd] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/jds/${encodeURIComponent(jdId)}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to load JD workspace.");
      }
      setJd(data.jd);
      setGaps(data.gaps ?? []);
      setProject(data.project ?? null);
      setMilestones(data.milestones ?? []);
      setMessages(data.messages ?? []);
      setUserSkillsCount(data.userSkillsCount ?? 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load workspace."
      );
    } finally {
      setLoading(false);
    }
  }, [jdId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/jds/${encodeURIComponent(jdId)}`, {
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          throw new Error(data.error ?? "Failed to load JD workspace.");
        }
        setJd(data.jd);
        setGaps(data.gaps ?? []);
        setProject(data.project ?? null);
        setMilestones(data.milestones ?? []);
        setMessages(data.messages ?? []);
        setUserSkillsCount(data.userSkillsCount ?? 0);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load workspace."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [jdId]);

  async function handleRunAnalysis() {
    setAnalyzing(true);
    setAnalyzeError(null);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 56000);
    try {
      const res = await fetch(`/api/jds/${encodeURIComponent(jdId)}/analyze`, {
        method: "POST",
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Gap analysis failed.");
      }
      setJd(data.jd);
      setGaps(data.gaps ?? []);
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setAnalyzeError(
        isAbort
          ? "Gap analysis took too long. Please click retry."
          : err instanceof Error
          ? err.message
          : "Gap analysis failed."
      );
    } finally {
      clearTimeout(timeoutId);
      setAnalyzing(false);
    }
  }

  async function handleGenerateProject() {
    setGenerating(true);
    setGenerateError(null);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 58000);
    try {
      const res = await fetch("/api/projects/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ jd_id: jdId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Project generation failed.");
      }
      setProject(data.project);
      setMilestones(data.milestones ?? []);
      if (Array.isArray(data.gaps)) {
        setGaps(data.gaps);
      }
      setActiveTab("sprint");
      setExpandedDay(1);
      setOpenQaIdx(null);
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "AbortError";
      setGenerateError(
        isAbort
          ? "Project generation took too long. Please click retry."
          : err instanceof Error
          ? err.message
          : "Project generation failed."
      );
    } finally {
      clearTimeout(timeoutId);
      setGenerating(false);
    }
  }

  async function handleToggleMilestone(milestone: ProjectMilestone) {
    setTogglingId(milestone.id);
    const nextValue = !milestone.is_completed;
    try {
      const res = await fetch(
        `/api/milestones/${encodeURIComponent(milestone.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_completed: nextValue }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMilestones((prev) =>
          prev.map((m) => (m.id === milestone.id ? data.milestone : m))
        );
        if (Array.isArray(data.gaps)) {
          setGaps(data.gaps);
        }
        if (typeof data.updatedMatchScore === "number") {
          setJd((prev) =>
            prev ? { ...prev, match_score: data.updatedMatchScore } : prev
          );
        }
      }
    } finally {
      setTogglingId(null);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-6 py-8">
        <div className="h-24 animate-pulse rounded-lg border border-[#E4E4E7] bg-[#FFFFFF]" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-56 animate-pulse rounded-lg border border-[#E4E4E7] bg-[#FFFFFF]" />
          <div className="h-56 animate-pulse rounded-lg border border-[#E4E4E7] bg-[#FFFFFF]" />
        </div>
      </div>
    );
  }

  if (error || !jd) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16 text-center">
        <div className="rounded-lg border border-[#C2410C]/30 bg-[#FFF7ED] p-8">
          <AlertCircle className="mx-auto h-6 w-6 text-[#C2410C]" />
          <p className="mt-2 text-sm font-medium text-[#C2410C]">
            {error ?? "Job description not found."}
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#111827]"
            >
              Back to Dashboard
            </Link>
            <button
              type="button"
              onClick={() => void loadWorkspace()}
              className="rounded-md bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF]"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const completedDays = milestones.filter((m) => m.is_completed).length;
  const totalDays = milestones.length || 7;
  const sprintPct =
    milestones.length > 0 ? Math.round((completedDays / totalDays) * 100) : 0;
  const nextPendingMilestone = milestones.find((m) => !m.is_completed) ?? null;
  const openGapsCount = gaps.filter((g) => g.status !== "proven").length;
  const provenGapsCount = gaps.filter((g) => g.status === "proven").length;
  const matchedSkills = Array.isArray(jd.matched_skills)
    ? jd.matched_skills
    : [];
  const activeDayNumber =
    expandedDay ?? nextPendingMilestone?.day_number ?? milestones[0]?.day_number ?? null;

  return (
    <div className="flex min-h-screen min-w-0">
      {/* Main Center Canvas */}
      <div className="min-w-0 flex-1 px-6 py-8">
        <div className="mx-auto max-w-4xl space-y-6">
          {/* Top Breadcrumb + Mentor Drawer Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] hover:text-[#111827]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
              Command Center
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowRawJd((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#52525B] hover:border-[#111827] hover:text-[#111827]"
              >
                <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
                {showRawJd ? "Hide Raw JD" : "View Raw JD"}
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen((prev) => !prev)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  drawerOpen
                    ? "bg-[#1D4ED8] text-[#FFFFFF]"
                    : "border border-[#1D4ED8]/30 bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-[#FFFFFF]"
                )}
              >
                <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.5} />
                {drawerOpen ? "Close Mentor" : "Open Mentor"}
              </button>
            </div>
          </div>

          {/* Match Meter Header */}
          <section className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-[#52525B]">
                  {jd.company_name}
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#111827]">
                  {jd.job_title}
                </h1>
                {jd.analysis_summary && (
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#52525B]">
                    {jd.analysis_summary}
                  </p>
                )}
              </div>

              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-[#0F766E]/25 bg-[#F0FDFA] px-3 py-1 font-mono text-sm font-semibold text-[#0F766E]">
                    {jd.match_score}% MATCH
                  </span>
                  {jd.analyzed_at &&
                    jd.match_score > jd.initial_match_score && (
                      <span className="font-mono text-xs text-[#52525B]">
                        (from {jd.initial_match_score}%)
                      </span>
                    )}
                </div>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="text-[#C2410C]">
                    {openGapsCount} missing
                  </span>
                  <span className="text-[#E4E4E7]">|</span>
                  <span className="text-[#0F766E]">
                    {provenGapsCount} proven
                  </span>
                </div>
              </div>
            </div>

            {userSkillsCount === 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#C2410C]/30 bg-[#FFF7ED] px-4 py-3 text-xs text-[#C2410C]">
                <span>
                  Add your current skills first so Gap Analysis can diff this JD
                  against your baseline.
                </span>
                <Link
                  href="/skills"
                  className="rounded bg-[#C2410C] px-3 py-1 font-medium text-[#FFFFFF]"
                >
                  Open Skill Inventory
                </Link>
              </div>
            )}

            {analyzeError && (
              <div className="mt-4 flex items-center gap-2 rounded-md border border-[#C2410C]/30 bg-[#FFF7ED] p-3 text-xs text-[#C2410C]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {analyzeError}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#E4E4E7] pt-4">
              <button
                type="button"
                disabled={analyzing || userSkillsCount === 0}
                onClick={() => void handleRunAnalysis()}
                className="inline-flex items-center gap-2 rounded-md bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937] disabled:opacity-50"
              >
                {analyzing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                )}
                {analyzing
                  ? "Analyzing JD vs Skills..."
                  : jd.analyzed_at
                  ? "Re-Run Gap Analysis"
                  : "Run Gap Analysis"}
              </button>

              {gaps.length > 0 && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => void handleGenerateProject()}
                  className="inline-flex items-center gap-2 rounded-md border border-[#1D4ED8] bg-[#EFF6FF] px-4 py-2 text-xs font-medium text-[#1D4ED8] transition-colors hover:bg-[#1D4ED8] hover:text-[#FFFFFF] disabled:opacity-50"
                >
                  {generating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Hammer className="h-3.5 w-3.5" strokeWidth={1.5} />
                  )}
                  {generating
                    ? "Architecting 7-Day Blueprint..."
                    : project
                    ? "Regenerate 7-Day Proof Project"
                    : "Generate 7-Day Proof Project"}
                </button>
              )}
            </div>
          </section>

          {/* Optional Raw JD Drawer */}
          {showRawJd && (
            <section className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
              <p className="mb-2 font-mono text-xs uppercase tracking-wider text-[#52525B]">
                Original Job Description
              </p>
              <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#52525B]">
                {jd.raw_jd}
              </pre>
            </section>
          )}

          {/* Focused Workspace Tabs (keeps page short & scannable) */}
          <nav
            aria-label="Workspace sections"
            className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-1.5"
          >
            <button
              type="button"
              onClick={() => setActiveTab("diff")}
              className={cn(
                "inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors",
                activeTab === "diff"
                  ? "bg-[#111827] text-[#FFFFFF]"
                  : "text-[#52525B] hover:bg-[#FAF9F6] hover:text-[#111827]"
              )}
            >
              <Target className="h-3.5 w-3.5" strokeWidth={1.5} />
              Skill Diff
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 font-mono text-[10px]",
                  activeTab === "diff"
                    ? "bg-[#FFFFFF]/15 text-[#FFFFFF]"
                    : "bg-[#FAF9F6] text-[#52525B]"
                )}
              >
                {openGapsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("sprint")}
              className={cn(
                "inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors",
                activeTab === "sprint"
                  ? "bg-[#111827] text-[#FFFFFF]"
                  : "text-[#52525B] hover:bg-[#FAF9F6] hover:text-[#111827]"
              )}
            >
              <Hammer className="h-3.5 w-3.5" strokeWidth={1.5} />
              7-Day Sprint
              {project && (
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[10px]",
                    activeTab === "sprint"
                      ? "bg-[#FFFFFF]/15 text-[#FFFFFF]"
                      : "bg-[#EFF6FF] text-[#1D4ED8]"
                  )}
                >
                  {completedDays}/{totalDays}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={!project || project.interview_qa.length === 0}
              onClick={() => setActiveTab("interview")}
              className={cn(
                "inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                activeTab === "interview"
                  ? "bg-[#111827] text-[#FFFFFF]"
                  : "text-[#52525B] hover:bg-[#FAF9F6] hover:text-[#111827]"
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
              Interview Prep
              {project && project.interview_qa.length > 0 && (
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[10px]",
                    activeTab === "interview"
                      ? "bg-[#FFFFFF]/15 text-[#FFFFFF]"
                      : "bg-[#FAF9F6] text-[#52525B]"
                  )}
                >
                  {project.interview_qa.length}
                </span>
              )}
            </button>
          </nav>

          {generateError && (
            <div className="flex items-center gap-2 rounded-md border border-[#C2410C]/30 bg-[#FFF7ED] p-3 text-xs text-[#C2410C]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {generateError}
            </div>
          )}

          {/* TAB 1: Skill Diff Matrix */}
          {activeTab === "diff" && (
          <section className="grid gap-4 md:grid-cols-2">
            {/* Matched / Proven Column */}
            <div className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#E4E4E7] pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className="h-4 w-4 text-[#0F766E]"
                    strokeWidth={1.5}
                  />
                  <h2 className="text-sm font-semibold text-[#111827]">
                    Matched / Proven Skills
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#0F766E]">
                  {matchedSkills.length + provenGapsCount}
                </span>
              </div>

              {matchedSkills.length === 0 && provenGapsCount === 0 ? (
                <p className="text-xs text-[#52525B]">
                  Run Gap Analysis to map your verified inventory against this
                  role.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {matchedSkills.map((item) => (
                    <div
                      key={item.skill_name}
                      className="rounded-md border border-[#0F766E]/20 bg-[#F0FDFA] p-3"
                    >
                      <span className="font-mono text-xs font-semibold text-[#0F766E]">
                        {item.skill_name}
                      </span>
                      <p className="mt-1 text-xs text-[#52525B]">
                        {item.evidence}
                      </p>
                    </div>
                  ))}
                  {gaps
                    .filter((g) => g.status === "proven")
                    .map((g) => (
                      <div
                        key={g.id}
                        className="rounded-md border border-[#0F766E]/30 bg-[#F0FDFA] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[#0F766E]">
                            {g.skill_name}
                          </span>
                          <span className="rounded bg-[#0F766E] px-1.5 py-0.5 font-mono text-[10px] text-[#FFFFFF]">
                            PROVEN VIA SPRINT
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Missing Gaps Column */}
            <div className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#E4E4E7] pb-3">
                <div className="flex items-center gap-2">
                  <Target
                    className="h-4 w-4 text-[#C2410C]"
                    strokeWidth={1.5}
                  />
                  <h2 className="text-sm font-semibold text-[#111827]">
                    Skill Gaps to Close
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#C2410C]">
                  {openGapsCount} open
                </span>
              </div>

              {gaps.length === 0 ? (
                <p className="text-xs text-[#52525B]">
                  {jd.analyzed_at
                    ? "Zero skill gaps detected for this role."
                    : "Run Gap Analysis to extract prioritized skill gaps."}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {gaps.map((gap) => {
                    const pMeta = PRIORITY_META[gap.priority];
                    const isProven = gap.status === "proven";
                    return (
                      <div
                        key={gap.id}
                        className={cn(
                          "rounded-md border p-3",
                          isProven
                            ? "border-[#0F766E]/25 bg-[#F0FDFA]/60"
                            : "border-[#C2410C]/20 bg-[#FFF7ED]/70"
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={cn(
                              "font-mono text-xs font-semibold",
                              isProven ? "text-[#0F766E]" : "text-[#111827]"
                            )}
                          >
                            {gap.skill_name}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium",
                                pMeta.className
                              )}
                            >
                              {pMeta.label}
                            </span>
                            <span className="font-mono text-[10px] uppercase text-[#52525B]">
                              {gap.status.replace("_", " ")}
                            </span>
                          </div>
                        </div>
                        {gap.reason && (
                          <p className="mt-1 text-xs text-[#52525B]">
                            {gap.reason}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
          )}

          {/* TAB 2: 7-Day Proof Blueprint & Compact Interactive Sprint Board */}
          {activeTab === "sprint" && !project && (
            <section className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-8 text-center">
              <Hammer className="mx-auto h-6 w-6 text-[#1D4ED8]" strokeWidth={1.5} />
              <h2 className="mt-2 text-base font-semibold text-[#111827]">
                No 7-Day Sprint Generated Yet
              </h2>
              <p className="mx-auto mt-1 max-w-md text-xs text-[#52525B]">
                {gaps.length > 0
                  ? "Generate a focused 1-week proof-of-work project tailored directly to your missing skills."
                  : "Run Gap Analysis first to identify missing skills, then generate your 7-day sprint."}
              </p>
              {gaps.length > 0 && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => void handleGenerateProject()}
                  className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  {generating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Hammer className="h-3.5 w-3.5" strokeWidth={1.5} />
                  )}
                  {generating
                    ? "Architecting 7-Day Blueprint..."
                    : "Generate 7-Day Proof Project"}
                </button>
              )}
            </section>
          )}

          {activeTab === "sprint" && project && (
            <section className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E4E7] pb-4">
                <div className="min-w-0 flex-1">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#1D4ED8]">
                    7-Day Proof Sprint
                  </span>
                  <h2 className="mt-0.5 text-lg font-bold tracking-tight text-[#111827]">
                    {project.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#52525B]">
                    {project.tagline}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-semibold",
                      completedDays === totalDays
                        ? "border-[#0F766E]/30 bg-[#F0FDFA] text-[#0F766E]"
                        : "border-[#1D4ED8]/25 bg-[#EFF6FF] text-[#1D4ED8]"
                    )}
                  >
                    {completedDays === totalDays && (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    DAY 0{completedDays} / 0{totalDays}
                  </span>
                  <Link
                    href="/projects"
                    className="text-[11px] font-medium text-[#1D4ED8] hover:underline"
                  >
                    Attach GitHub / Live URL →
                  </Link>
                </div>
              </div>

              {/* Compact Progress Bar + Stack Chips */}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {project.tech_stack.slice(0, 6).map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-[#E4E4E7] bg-[#FAF9F6] px-2 py-0.5 font-mono text-[11px] text-[#111827]"
                    >
                      {tech}
                    </span>
                  ))}
                  {project.tech_stack.length > 6 && (
                    <span className="font-mono text-[11px] text-[#52525B]">
                      +{project.tech_stack.length - 6} more
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowOverview((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#52525B] hover:text-[#111827]"
                >
                  {showOverview ? "Hide Architecture & Features" : "Architecture & Features"}
                  {showOverview ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EFF6FF]">
                <div
                  className={cn(
                    "h-full transition-all duration-300",
                    completedDays === totalDays
                      ? "bg-[#0F766E]"
                      : "bg-[#1D4ED8]"
                  )}
                  style={{ width: `${sprintPct}%` }}
                />
              </div>

              {/* Collapsible Architecture & Features (hidden by default to avoid wall of text) */}
              {showOverview && (
                <div className="mt-4 rounded-md border border-[#E4E4E7] bg-[#FAF9F6] p-4">
                  <p className="text-xs leading-relaxed text-[#111827]">
                    {project.architecture_summary}
                  </p>
                  {project.core_features.length > 0 && (
                    <ul className="mt-2.5 grid gap-1.5 text-xs text-[#52525B] sm:grid-cols-2">
                      {project.core_features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#111827]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Day 1-7 Compact Accordion Checklist (only active day expanded) */}
              <div className="mt-5">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                    7-Day Checklist
                  </h3>
                  <span className="text-[11px] text-[#52525B]">
                    Click a day for details · Complete 7/7 to auto-prove gaps
                  </span>
                </div>

                <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-lg border border-[#E4E4E7]">
                  {milestones.map((ms) => {
                    const isExpanded = activeDayNumber === ms.day_number;
                    return (
                      <div
                        key={ms.id}
                        className={cn(
                          "transition-colors",
                          ms.is_completed ? "bg-[#F0FDFA]/50" : "bg-[#FFFFFF]"
                        )}
                      >
                        <div className="flex items-center gap-3 px-3.5 py-2.5">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={ms.is_completed}
                            aria-label={`Mark Day ${ms.day_number} complete`}
                            disabled={togglingId === ms.id}
                            onClick={() => void handleToggleMilestone(ms)}
                            className={cn(
                              "flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors",
                              ms.is_completed
                                ? "border-[#0F766E] bg-[#0F766E] text-[#FFFFFF]"
                                : "border-[#E4E4E7] bg-[#FFFFFF] hover:border-[#111827]"
                            )}
                          >
                            {togglingId === ms.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : ms.is_completed ? (
                              <Check className="h-3 w-3" strokeWidth={2.5} />
                            ) : null}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedDay(isExpanded ? -1 : ms.day_number)
                            }
                            className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="shrink-0 font-mono text-[11px] font-semibold text-[#1D4ED8]">
                                DAY 0{ms.day_number}
                              </span>
                              <span
                                className={cn(
                                  "truncate text-xs font-medium",
                                  ms.is_completed
                                    ? "text-[#52525B] line-through"
                                    : "text-[#111827]"
                                )}
                              >
                                {ms.title}
                              </span>
                            </div>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#52525B]" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#52525B]" />
                            )}
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="border-t border-[#E4E4E7]/70 bg-[#FAF9F6] px-11 py-2.5 text-xs leading-relaxed text-[#52525B]">
                            {ms.task_details}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* TAB 3: Interview Defense Accordion */}
          {activeTab === "interview" && project && project.interview_qa.length > 0 && (
            <section className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
              <div className="mb-3.5 border-b border-[#E4E4E7] pb-3">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#52525B]">
                  Interview Defense
                </p>
                <h2 className="mt-0.5 text-sm font-semibold text-[#111827]">
                  5 Questions Recruiters Will Ask — Click any to view talking points
                </h2>
              </div>

              <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-lg border border-[#E4E4E7]">
                {project.interview_qa.map((qa, idx) => {
                  const isOpen = openQaIdx === idx;
                  return (
                    <div key={qa.question} className="bg-[#FFFFFF]">
                      <button
                        type="button"
                        onClick={() => setOpenQaIdx(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-[#FAF9F6]"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#1D4ED8]">
                            Q0{idx + 1} · {qa.focus_area}
                          </span>
                          <p className="mt-0.5 text-xs font-medium text-[#111827]">
                            {qa.question}
                          </p>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 shrink-0 text-[#52525B]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 shrink-0 text-[#52525B]" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="border-t border-[#E4E4E7] bg-[#FAF9F6] px-4 py-3">
                          <ul className="space-y-1.5 text-xs leading-relaxed text-[#111827]">
                            {qa.talking_points.map((point) => (
                              <li key={point} className="flex items-start gap-2">
                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F766E]" />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Collapsible Context-Aware Gemini Mentor Drawer */}
      <MentorDrawer
        jdId={jdId}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        messages={messages}
        onMessagesAppended={(newMsgs) =>
          setMessages((prev) => [...prev, ...newMsgs])
        }
        contextLabel={`${jd.company_name} · ${jd.match_score}% MATCH`}
        pendingDayNumber={nextPendingMilestone?.day_number ?? null}
      />
    </div>
  );
}
