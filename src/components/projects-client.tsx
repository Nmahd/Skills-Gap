"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  FolderGit2,
  ExternalLink,
  CheckCircle2,
  Save,
  Loader2,
  AlertCircle,
  ArrowUpRight,
} from "lucide-react";

interface EnrichedProject {
  id: string;
  jd_id: string;
  title: string;
  tagline: string;
  tech_stack: string[];
  github_url: string | null;
  live_url: string | null;
  company_name: string;
  job_title: string;
  match_score: number;
  completed_days: number;
  total_days: number;
  proven_skills: string[];
  targeted_skills: string[];
}

export function ProjectsClient() {
  const [projects, setProjects] = useState<EnrichedProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<
    Record<string, { github_url: string; live_url: string }>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<
    Record<string, { type: "ok" | "err"; text: string }>
  >({});

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to load proof portfolio.");
      }
      const list: EnrichedProject[] = data.projects ?? [];
      setProjects(list);
      const nextDrafts: Record<string, { github_url: string; live_url: string }> =
        {};
      for (const p of list) {
        nextDrafts[p.id] = {
          github_url: p.github_url ?? "",
          live_url: p.live_url ?? "",
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load projects."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/projects", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          throw new Error(data.error ?? "Failed to load proof portfolio.");
        }
        const list: EnrichedProject[] = data.projects ?? [];
        setProjects(list);
        const nextDrafts: Record<
          string,
          { github_url: string; live_url: string }
        > = {};
        for (const p of list) {
          nextDrafts[p.id] = {
            github_url: p.github_url ?? "",
            live_url: p.live_url ?? "",
          };
        }
        setDrafts(nextDrafts);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load projects."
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

  async function handleSaveLinks(projectId: string) {
    const draft = drafts[projectId];
    if (!draft) return;
    setSavingId(projectId);
    setSaveFeedback((prev) => {
      const next = { ...prev };
      delete next[projectId];
      return next;
    });

    try {
      const res = await fetch("/api/projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: projectId,
          github_url: draft.github_url.trim(),
          live_url: draft.live_url.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to save links.");
      }
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                github_url: data.project.github_url,
                live_url: data.project.live_url,
              }
            : p
        )
      );
      setSaveFeedback((prev) => ({
        ...prev,
        [projectId]: { type: "ok", text: "Proof links saved to database." },
      }));
    } catch (err) {
      setSaveFeedback((prev) => ({
        ...prev,
        [projectId]: {
          type: "err",
          text: err instanceof Error ? err.message : "Could not save links.",
        },
      }));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="border-b border-[#E4E4E7] pb-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[#52525B]">
          Proof Portfolio Tracker
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#111827]">
          Shipped 7-Day Proof Projects
        </h1>
        <p className="mt-1 text-sm text-[#52525B]">
          Attach your live deployment and GitHub repository URLs to every
          reverse-mapped project.
        </p>
      </div>

      <div className="mt-6">
        {loading && (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-52 animate-pulse rounded-lg border border-[#E4E4E7] bg-[#FFFFFF]"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-lg border border-[#C2410C]/30 bg-[#FFF7ED] p-6 text-center">
            <p className="text-sm font-medium text-[#C2410C]">{error}</p>
            <button
              type="button"
              onClick={() => void fetchProjects()}
              className="mt-3 rounded-md bg-[#111827] px-4 py-1.5 text-xs font-medium text-[#FFFFFF]"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && projects.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E4E4E7] bg-[#FFFFFF] py-16 text-center">
            <FolderGit2 className="h-8 w-8 text-[#52525B]" strokeWidth={1.5} />
            <h2 className="mt-3 text-base font-semibold text-[#111827]">
              No proof projects generated yet
            </h2>
            <p className="mt-1 max-w-md text-sm text-[#52525B]">
              Open any analyzed job description in your Command Center and click
              “Generate 7-Day Proof Project”.
            </p>
            <Link
              href="/dashboard"
              className="mt-5 rounded-md bg-[#111827] px-4 py-2 text-xs font-medium text-[#FFFFFF]"
            >
              Go to Command Center
            </Link>
          </div>
        )}

        {!loading && !error && projects.length > 0 && (
          <div className="space-y-5">
            {projects.map((project) => {
              const isComplete =
                project.completed_days >= project.total_days &&
                project.total_days > 0;
              const pct = Math.round(
                (project.completed_days / (project.total_days || 7)) * 100
              );
              const draft = drafts[project.id] ?? {
                github_url: "",
                live_url: "",
              };
              const fb = saveFeedback[project.id];

              return (
                <article
                  key={project.id}
                  className="rounded-lg border border-[#E4E4E7] bg-[#FFFFFF] p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs uppercase tracking-wider text-[#52525B]">
                          {project.company_name} · {project.job_title}
                        </span>
                        {isComplete ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#0F766E]/25 bg-[#F0FDFA] px-2 py-0.5 font-mono text-[11px] font-medium text-[#0F766E]">
                            <CheckCircle2 className="h-3 w-3" />
                            PROOF SHIPPED
                          </span>
                        ) : (
                          <span className="rounded-md border border-[#1D4ED8]/25 bg-[#EFF6FF] px-2 py-0.5 font-mono text-[11px] font-medium text-[#1D4ED8]">
                            DAY 0{project.completed_days} / 0{project.total_days}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-1.5 text-lg font-semibold text-[#111827]">
                        {project.title}
                      </h2>
                      <p className="mt-0.5 text-sm text-[#52525B]">
                        {project.tagline}
                      </p>
                    </div>

                    <Link
                      href={`/jds/${project.jd_id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E4E4E7] px-3 py-1.5 text-xs font-medium text-[#111827] hover:border-[#111827]"
                    >
                      Open Sprint
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </Link>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#FAF9F6]">
                    <div
                      className={
                        isComplete
                          ? "h-full bg-[#0F766E] transition-all"
                          : "h-full bg-[#1D4ED8] transition-all"
                      }
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {/* Tech Stack */}
                  {project.tech_stack.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {project.tech_stack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded border border-[#E4E4E7] bg-[#FAF9F6] px-2 py-0.5 font-mono text-[11px] text-[#52525B]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Proof URL Inputs */}
                  <div className="mt-5 grid gap-3 border-t border-[#E4E4E7] pt-5 md:grid-cols-12 md:items-end">
                    <div className="md:col-span-5">
                      <label className="mb-1 block text-xs font-medium text-[#111827]">
                        GitHub Repository URL
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="url"
                          value={draft.github_url}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [project.id]: {
                                ...draft,
                                github_url: e.target.value,
                              },
                            }))
                          }
                          placeholder="https://github.com/username/repo"
                          className="w-full rounded-md border border-[#E4E4E7] px-3 py-1.5 font-mono text-xs text-[#111827] focus:border-[#111827] focus:outline-none"
                        />
                        {project.github_url && (
                          <a
                            href={project.github_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Open GitHub repository"
                            className="rounded-md border border-[#E4E4E7] p-1.5 text-[#52525B] hover:text-[#111827]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="md:col-span-5">
                      <label className="mb-1 block text-xs font-medium text-[#111827]">
                        Live Demo URL
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="url"
                          value={draft.live_url}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [project.id]: {
                                ...draft,
                                live_url: e.target.value,
                              },
                            }))
                          }
                          placeholder="https://your-proof-demo.vercel.app"
                          className="w-full rounded-md border border-[#E4E4E7] px-3 py-1.5 font-mono text-xs text-[#111827] focus:border-[#111827] focus:outline-none"
                        />
                        {project.live_url && (
                          <a
                            href={project.live_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Open Live Demo"
                            className="rounded-md border border-[#E4E4E7] p-1.5 text-[#52525B] hover:text-[#111827]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <button
                        type="button"
                        disabled={savingId === project.id}
                        onClick={() => void handleSaveLinks(project.id)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-md bg-[#111827] px-3 py-1.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#1F2937] disabled:opacity-50"
                      >
                        {savingId === project.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
                        )}
                        Save
                      </button>
                    </div>
                  </div>

                  {fb && (
                    <div
                      className={
                        fb.type === "ok"
                          ? "mt-2.5 flex items-center gap-1.5 text-xs text-[#0F766E]"
                          : "mt-2.5 flex items-center gap-1.5 text-xs text-[#C2410C]"
                      }
                    >
                      {fb.type === "ok" ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5" />
                      )}
                      {fb.text}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
