"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  ArrowUpRight,
  Trash2,
  AlertCircle,
  RefreshCw,
  X,
  Loader2,
  FileText,
  Layers,
  Check,
  Lock,
} from "lucide-react";
import { formatRelativeDate } from "@/lib/utils";

interface DashboardJd {
  id: string;
  company_name: string;
  job_title: string;
  match_score: number;
  analyzed_at: string | null;
  created_at: string;
  total_gaps: number;
  open_gaps: number;
  proven_gaps: number;
  project_id: string | null;
  project_title: string | null;
  completed_days: number;
  total_days: number;
}

export function DashboardClient() {
  const router = useRouter();
  const [jds, setJds] = useState<DashboardJd[]>([]);
  const [skillsCount, setSkillsCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Quick Action Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [rawJd, setRawJd] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchData = useCallback(async (isInitial = false) => {
    if (!isInitial) {
      setLoading(true);
      setError(null);
    }
    try {
      const [jdsRes, skillsRes] = await Promise.all([
        fetch("/api/jds", { cache: "no-store" }),
        fetch("/api/skills", { cache: "no-store" }),
      ]);
      if (!jdsRes.ok) {
        const body = await jdsRes.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to load job descriptions.");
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
          throw new Error(body.error ?? "Failed to load job descriptions.");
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
      setModalOpen(false);
      setCompanyName("");
      setJobTitle("");
      setRawJd("");
      router.push(`/jds/${data.jd.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create JD.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteJd(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/jds?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setJds((prev) => prev.filter((item) => item.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  }

  // KPI calculations
  const totalJds = jds.length;
  const analyzedJds = jds.filter((j) => j.analyzed_at !== null);
  const avgMatch =
    analyzedJds.length > 0
      ? Math.round(
          analyzedJds.reduce((sum, j) => sum + j.match_score, 0) /
            analyzedJds.length
        )
      : 0;
  const openGaps = jds.reduce((sum, j) => sum + j.open_gaps, 0);
  const activeProjects = jds.filter((j) => j.project_id !== null);
  const totalCompletedDays = activeProjects.reduce(
    (sum, j) => sum + j.completed_days,
    0
  );
  const totalSprintDays = activeProjects.reduce(
    (sum, j) => sum + (j.total_days || 7),
    0
  );
  const sprintPct =
    totalSprintDays > 0
      ? Math.round((totalCompletedDays / totalSprintDays) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E7] pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-[#52525B]">
            Command Center
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#111827]">
            Target Roles & Proof Sprints
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/skills"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-3.5 py-2 text-xs font-medium text-[#111827] transition-colors hover:border-[#111827]"
          >
            <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
            Skills ({skillsCount})
          </Link>
          <button
            type="button"
            disabled={!loading && skillsCount === 0}
            onClick={() => setModalOpen(true)}
            title={
              skillsCount === 0
                ? "Complete Step 1 (add at least 1 skill) first"
                : "Analyze New Job Description"
            }
            className="inline-flex items-center gap-1.5 rounded-md bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {!loading && skillsCount === 0 ? (
              <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Plus className="h-4 w-4" strokeWidth={1.5} />
            )}
            Analyze New JD
          </button>
        </div>
      </div>

      {/* Strict 1 -> 2 -> 3 Studio Progress Stepper */}
      {!loading && !error && (
        <div className="mt-6 grid gap-3 rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-3 md:grid-cols-3">
          {/* Step 1 */}
          <Link
            href="/skills"
            className={
              skillsCount > 0
                ? "flex items-center gap-3 rounded-lg bg-[#F0FDFA] px-3.5 py-2.5 text-xs text-[#0F766E]"
                : "flex items-center gap-3 rounded-lg bg-[#FFF7ED] px-3.5 py-2.5 text-xs text-[#C2410C] ring-1 ring-[#C2410C]/30"
            }
          >
            <span
              className={
                skillsCount > 0
                  ? "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-[#FFFFFF]"
                  : "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C2410C] font-semibold text-[#FFFFFF]"
              }
            >
              {skillsCount > 0 ? <Check className="h-3.5 w-3.5" /> : "1"}
            </span>
            <div>
              <p className="font-semibold">Step 1 · Profile & Skills</p>
              <p className="opacity-80">
                {skillsCount > 0
                  ? `${skillsCount} baseline skills ready`
                  : "Required first — add or upload PDF"}
              </p>
            </div>
          </Link>

          {/* Step 2 */}
          <button
            type="button"
            disabled={skillsCount === 0}
            onClick={() => setModalOpen(true)}
            className={
              analyzedJds.length > 0
                ? "flex items-center gap-3 rounded-lg bg-[#F0FDFA] px-3.5 py-2.5 text-left text-xs text-[#0F766E]"
                : skillsCount > 0
                ? "flex items-center gap-3 rounded-lg bg-[#EFF6FF] px-3.5 py-2.5 text-left text-xs text-[#1D4ED8] ring-1 ring-[#1D4ED8]/25"
                : "flex cursor-not-allowed items-center gap-3 rounded-lg bg-[#FAF9F6] px-3.5 py-2.5 text-left text-xs text-[#52525B] opacity-60"
            }
          >
            <span
              className={
                analyzedJds.length > 0
                  ? "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-[#FFFFFF]"
                  : skillsCount > 0
                  ? "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] font-semibold text-[#FFFFFF]"
                  : "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#E4E4E7] bg-[#FFFFFF]"
              }
            >
              {analyzedJds.length > 0 ? (
                <Check className="h-3.5 w-3.5" />
              ) : skillsCount === 0 ? (
                <Lock className="h-3 w-3" />
              ) : (
                "2"
              )}
            </span>
            <div>
              <p className="font-semibold">Step 2 · Analyze Target JD</p>
              <p className="opacity-80">
                {analyzedJds.length > 0
                  ? `${analyzedJds.length} role${analyzedJds.length === 1 ? "" : "s"} analyzed`
                  : skillsCount > 0
                  ? "Paste a JD to spot missing gaps"
                  : "Complete Step 1 to unlock"}
              </p>
            </div>
          </button>

          {/* Step 3 */}
          <Link
            href={activeProjects.length > 0 ? "/projects" : "/dashboard"}
            className={
              sprintPct === 100 && activeProjects.length > 0
                ? "flex items-center gap-3 rounded-lg bg-[#F0FDFA] px-3.5 py-2.5 text-xs text-[#0F766E]"
                : analyzedJds.length > 0
                ? "flex items-center gap-3 rounded-lg bg-[#EFF6FF] px-3.5 py-2.5 text-xs text-[#1D4ED8]"
                : "pointer-events-none flex items-center gap-3 rounded-lg bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#52525B] opacity-60"
            }
          >
            <span
              className={
                sprintPct === 100 && activeProjects.length > 0
                  ? "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-[#FFFFFF]"
                  : analyzedJds.length > 0
                  ? "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] font-semibold text-[#FFFFFF]"
                  : "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#E4E4E7] bg-[#FFFFFF]"
              }
            >
              {sprintPct === 100 && activeProjects.length > 0 ? (
                <Check className="h-3.5 w-3.5" />
              ) : analyzedJds.length === 0 ? (
                <Lock className="h-3 w-3" />
              ) : (
                "3"
              )}
            </span>
            <div>
              <p className="font-semibold">Step 3 · Ship 7-Day Proof</p>
              <p className="opacity-80">
                {activeProjects.length > 0
                  ? `${totalCompletedDays}/${totalSprintDays} sprint days shipped`
                  : analyzedJds.length > 0
                  ? "Open a JD to generate sprint"
                  : "Complete Step 2 to unlock"}
              </p>
            </div>
          </Link>
        </div>
      )}

      {/* Top KPI Row */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#52525B]">
            Saved Target JDs
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#111827]">
            {loading ? "—" : totalJds}
          </p>
          <p className="mt-1 text-xs text-[#52525B]">
            {analyzedJds.length} analyzed
          </p>
        </div>

        <div className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#52525B]">
            Average Match Score
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#0F766E]">
            {loading ? "—" : `${avgMatch}%`}
          </p>
          <p className="mt-1 text-xs text-[#52525B]">
            Across analyzed roles
          </p>
        </div>

        <div className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#52525B]">
            Open Skill Gaps
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#C2410C]">
            {loading ? "—" : openGaps}
          </p>
          <p className="mt-1 text-xs text-[#52525B]">
            Waiting for 7-day proof
          </p>
        </div>

        <div className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#52525B]">
            Active Sprint Progress
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#1D4ED8]">
            {loading ? "—" : `${sprintPct}%`}
          </p>
          <p className="mt-1 text-xs text-[#52525B]">
            {totalCompletedDays}/{totalSprintDays || 0} milestone days shipped
          </p>
        </div>
      </div>

      {/* Content Area: Loading / Error / Empty / Grid */}
      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#52525B]">
            Target Job Descriptions
          </h2>
          <button
            type="button"
            onClick={() => void fetchData()}
            className="inline-flex items-center gap-1.5 text-xs text-[#52525B] hover:text-[#111827]"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
            Refresh
          </button>
        </div>

        {loading && (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="h-44 animate-pulse rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-6"
              >
                <div className="h-4 w-28 rounded bg-[#E4E4E7]" />
                <div className="mt-3 h-6 w-56 rounded bg-[#E4E4E7]" />
                <div className="mt-6 h-2 w-full rounded bg-[#FAF9F6]" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-col items-center justify-center rounded-lg border border-[#C2410C]/30 bg-[#FFF7ED] p-8 text-center">
            <AlertCircle
              className="h-6 w-6 text-[#C2410C]"
              strokeWidth={1.5}
            />
            <p className="mt-2 text-sm font-medium text-[#C2410C]">{error}</p>
            <button
              type="button"
              onClick={() => void fetchData()}
              className="mt-4 rounded-md bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF]"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && jds.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E4E4E7] bg-[#FFFFFF] px-6 py-16 text-center">
            <FileText className="h-8 w-8 text-[#52525B]" strokeWidth={1.5} />
            <h3 className="mt-3 text-base font-semibold text-[#111827]">
              No target job descriptions yet
            </h3>
            <p className="mt-1 max-w-md text-sm text-[#52525B]">
              Paste a real job description to run a Skill Diff Matrix and
              generate your first 7-day proof-of-work project.
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} />
              Analyze New Job Description
            </button>
          </div>
        )}

        {!loading && !error && jds.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {jds.map((jd) => {
              const progressPct =
                jd.total_days > 0
                  ? Math.round((jd.completed_days / jd.total_days) * 100)
                  : 0;
              return (
                <div
                  key={jd.id}
                  className="group flex flex-col justify-between rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-5 transition-colors hover:border-[#111827]/40"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-xs uppercase tracking-wider text-[#52525B]">
                          {jd.company_name}
                        </span>
                        <h3 className="mt-1 text-base font-semibold text-[#111827]">
                          <Link
                            href={`/jds/${jd.id}`}
                            className="hover:underline underline-offset-4"
                          >
                            {jd.job_title}
                          </Link>
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {jd.analyzed_at ? (
                          <span className="rounded-md border border-[#0F766E]/20 bg-[#F0FDFA] px-2 py-0.5 font-mono text-xs font-medium text-[#0F766E]">
                            {jd.match_score}% MATCH
                          </span>
                        ) : (
                          <span className="rounded-md border border-[#E4E4E7] bg-[#FAF9F6] px-2 py-0.5 font-mono text-xs text-[#52525B]">
                            PENDING
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteJd(jd.id)}
                          disabled={deletingId === jd.id}
                          aria-label={`Delete ${jd.job_title}`}
                          className="rounded p-1 text-[#52525B] opacity-60 transition-opacity hover:bg-[#FFF7ED] hover:text-[#C2410C] group-hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded border border-[#C2410C]/20 bg-[#FFF7ED] px-2 py-0.5 font-mono text-[#C2410C]">
                        {jd.open_gaps} open gaps
                      </span>
                      {jd.proven_gaps > 0 && (
                        <span className="rounded border border-[#0F766E]/20 bg-[#F0FDFA] px-2 py-0.5 font-mono text-[#0F766E]">
                          {jd.proven_gaps} proven
                        </span>
                      )}
                      <span className="ml-auto font-mono text-[11px] text-[#52525B]">
                        {formatRelativeDate(jd.created_at)}
                      </span>
                    </div>
                  </div>

                  {/* Sprint progress bar */}
                  <div className="mt-5 border-t border-[#E4E4E7] pt-4">
                    {jd.project_id ? (
                      <div>
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="truncate font-medium text-[#111827]">
                            {jd.project_title}
                          </span>
                          <span className="ml-2 shrink-0 font-mono text-[#1D4ED8]">
                            DAY 0{jd.completed_days}/0{jd.total_days}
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
                      <p className="text-xs text-[#52525B]">
                        No 7-day proof sprint generated yet.
                      </p>
                    )}

                    <div className="mt-4 flex justify-end">
                      <Link
                        href={`/jds/${jd.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#111827] hover:text-[#1D4ED8]"
                      >
                        Open Workspace
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Analyze New JD Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-jd-modal-title"
        >
          <div className="w-full max-w-xl rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-4">
              <div>
                <h2
                  id="new-jd-modal-title"
                  className="text-base font-semibold text-[#111827]"
                >
                  Analyze New Job Description
                </h2>
                <p className="text-xs text-[#52525B]">
                  Save the target role to open the Skill Diff Matrix & 7-Day
                  Blueprint Studio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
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
                    Company Name
                  </label>
                  <input
                    id="company_name"
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Linear, Vercel, Stripe"
                    className="w-full rounded-md border border-[#E4E4E7] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="job_title"
                    className="mb-1.5 block text-xs font-medium text-[#111827]"
                  >
                    Job Title
                  </label>
                  <input
                    id="job_title"
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Full-Stack Engineer"
                    className="w-full rounded-md border border-[#E4E4E7] px-3 py-2 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="raw_jd"
                    className="text-xs font-medium text-[#111827]"
                  >
                    Raw Job Description
                  </label>
                  <span className="font-mono text-[11px] text-[#52525B]">
                    {rawJd.length}/15,000
                  </span>
                </div>
                <textarea
                  id="raw_jd"
                  required
                  minLength={40}
                  maxLength={15000}
                  rows={8}
                  value={rawJd}
                  onChange={(e) => setRawJd(e.target.value)}
                  placeholder="Paste the full job requirements, responsibilities, and preferred qualifications..."
                  className="w-full rounded-md border border-[#E4E4E7] px-3 py-2 text-sm leading-relaxed text-[#111827] focus:border-[#111827] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E4E4E7] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md border border-[#E4E4E7] px-4 py-2 text-xs font-medium text-[#52525B] hover:text-[#111827]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-md bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#1F2937] disabled:opacity-50"
                >
                  {submitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Save & Open Workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
