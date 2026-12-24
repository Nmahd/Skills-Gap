"use client";

import { useState } from "react";
import { TrendingUp, BarChart3 } from "lucide-react";
import type { DashboardJd } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface DashboardChartsProps {
  jds: DashboardJd[];
  avgMatch: number;
}

export function DashboardCharts({ jds, avgMatch }: DashboardChartsProps) {
  const [chartMode, setChartMode] = useState<"sprint" | "roles">("sprint");
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [hoveredRoleId, setHoveredRoleId] = useState<string | null>(null);

  // Aggregate skill coverage across analyzed roles
  const totalMatched = jds.reduce((sum, j) => sum + (j.matched_count || 0), 0);
  const totalProven = jds.reduce((sum, j) => sum + (j.proven_gaps || 0), 0);
  const totalOpen = jds.reduce((sum, j) => sum + (j.open_gaps || 0), 0);
  const totalEvaluated = totalMatched + totalProven + totalOpen;

  const matchedPct =
    totalEvaluated > 0 ? Math.round((totalMatched / totalEvaluated) * 100) : 0;
  const provenPct =
    totalEvaluated > 0 ? Math.round((totalProven / totalEvaluated) * 100) : 0;
  const openPct =
    totalEvaluated > 0 ? Math.max(0, 100 - matchedPct - provenPct) : 0;

  // Radial gauge geometry
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const clampedMatch = Math.min(100, Math.max(0, avgMatch));
  const strokeDashoffset =
    circumference - (clampedMatch / 100) * circumference;

  // Primary active sprint JD for trajectory graph
  const activeSprintJd =
    jds.find((j) => j.project_id && j.completed_days < (j.total_days || 7)) ??
    jds.find((j) => j.project_id) ??
    jds[0] ??
    null;

  // Build Day 0 -> Day 7 trajectory points
  const baseScore = activeSprintJd?.initial_match_score ?? activeSprintJd?.match_score ?? 0;
  const totalDays = activeSprintJd?.total_days || 7;
  const completedDays = activeSprintJd?.completed_days || 0;

  const trajectoryPoints = Array.from({ length: totalDays + 1 }, (_, idx) => {
    const projectedScore = Math.round(
      baseScore + ((100 - baseScore) * idx) / totalDays
    );
    const milestone =
      idx === 0
        ? null
        : activeSprintJd?.milestones.find((m) => m.day_number === idx) ?? null;
    const reached = idx === 0 || idx <= completedDays;
    return {
      day: idx,
      label: idx === 0 ? "Start" : `D${idx}`,
      score: projectedScore,
      reached,
      title:
        idx === 0
          ? "Baseline JD Match"
          : milestone?.title ?? `Day ${idx} Milestone`,
    };
  });

  // SVG chart dimensions (viewBox 420 x 170)
  const chartW = 420;
  const chartH = 170;
  const padL = 32;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const getX = (index: number) =>
    padL + (index / Math.max(1, trajectoryPoints.length - 1)) * plotW;
  const getY = (score: number) => padT + plotH - (score / 100) * plotH;

  const fullPathD = trajectoryPoints
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${getX(i).toFixed(1)} ${getY(pt.score).toFixed(1)}`)
    .join(" ");

  const reachedPoints = trajectoryPoints.filter((pt) => pt.reached);
  const reachedPathD = reachedPoints
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${getX(pt.day).toFixed(1)} ${getY(pt.score).toFixed(1)}`)
    .join(" ");

  const fullAreaD = `${fullPathD} L ${getX(trajectoryPoints.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${padL} ${(padT + plotH).toFixed(1)} Z`;

  const activeHoverPoint =
    hoveredDay !== null
      ? trajectoryPoints.find((p) => p.day === hoveredDay) ?? null
      : null;

  const analyzedRoles = jds.slice(0, 5);

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* Left Graph: Readiness Gauge + Skill Coverage */}
      <div className="flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-5 lg:col-span-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">
              Readiness Score
            </h2>
            <p className="text-xs text-[#71717A]">
              Avg match vs. open gaps
            </p>
          </div>
          <span className="rounded-md bg-[#F0FDFA] px-2 py-0.5 font-mono text-[11px] font-medium text-[#0F766E]">
            Target 100%
          </span>
        </div>

        <div className="my-4 flex items-center gap-6">
          {/* Circular SVG Gauge */}
          <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
            <svg
              className="-rotate-90 h-32 w-32"
              viewBox="0 0 128 128"
              aria-label={`Readiness score ${clampedMatch}%`}
            >
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="#F4F4F5"
                strokeWidth="10"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={clampedMatch >= 70 ? "#0F766E" : clampedMatch >= 35 ? "#1D4ED8" : "#C2410C"}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-2xl font-bold text-[#111827]">
                {clampedMatch}%
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-[#71717A]">
                Ready
              </span>
            </div>
          </div>

          {/* Minimal 3-stat breakdown */}
          <div className="flex-1 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-[#52525B]">
                <span className="h-2 w-2 rounded-full bg-[#0F766E]" />
                Matched
              </span>
              <span className="font-mono font-semibold text-[#111827]">
                {totalMatched}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-[#52525B]">
                <span className="h-2 w-2 rounded-full bg-[#1D4ED8]" />
                Proven
              </span>
              <span className="font-mono font-semibold text-[#111827]">
                {totalProven}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-[#52525B]">
                <span className="h-2 w-2 rounded-full bg-[#C2410C]" />
                Open Gaps
              </span>
              <span className="font-mono font-semibold text-[#C2410C]">
                {totalOpen}
              </span>
            </div>
          </div>
        </div>

        {/* Stacked Coverage Bar */}
        <div>
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#F4F4F5]">
            {totalEvaluated > 0 ? (
              <>
                <div
                  className="h-full bg-[#0F766E] transition-all duration-500"
                  style={{ width: `${matchedPct}%` }}
                  title={`Matched: ${totalMatched}`}
                />
                <div
                  className="h-full bg-[#1D4ED8] transition-all duration-500"
                  style={{ width: `${provenPct}%` }}
                  title={`Proven: ${totalProven}`}
                />
                <div
                  className="h-full bg-[#C2410C]/80 transition-all duration-500"
                  style={{ width: `${openPct}%` }}
                  title={`Open Gaps: ${totalOpen}`}
                />
              </>
            ) : (
              <div className="h-full w-full bg-[#E4E4E7]" />
            )}
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-[#71717A]">
            <span>{totalEvaluated} total requirements</span>
            <span>
              {totalOpen > 0
                ? `+${100 - clampedMatch}% unlockable`
                : totalEvaluated > 0
                ? "All gaps closed"
                : "Analyze a JD to start"}
            </span>
          </div>
        </div>
      </div>

      {/* Right Graph: 7-Day Match Trajectory / Role Comparison */}
      <div className="flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">
              {chartMode === "sprint"
                ? "7-Day Match Growth Curve"
                : "Match Score by Role"}
            </h2>
            <p className="text-xs text-[#71717A]">
              {chartMode === "sprint"
                ? activeSprintJd
                  ? `${activeSprintJd.company_name} · ${baseScore}% → 100% projected`
                  : "Ship daily proof to climb to 100%"
                : `${analyzedRoles.length} target role${analyzedRoles.length === 1 ? "" : "s"} tracked`}
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] p-0.5">
            <button
              type="button"
              onClick={() => setChartMode("sprint")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                chartMode === "sprint"
                  ? "bg-[#FFFFFF] text-[#111827] shadow-2xs"
                  : "text-[#71717A] hover:text-[#111827]"
              )}
            >
              <TrendingUp className="h-3 w-3" />
              Sprint Curve
            </button>
            <button
              type="button"
              onClick={() => setChartMode("roles")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                chartMode === "roles"
                  ? "bg-[#FFFFFF] text-[#111827] shadow-2xs"
                  : "text-[#71717A] hover:text-[#111827]"
              )}
            >
              <BarChart3 className="h-3 w-3" />
              By Role
            </button>
          </div>
        </div>

        {chartMode === "sprint" ? (
          <div className="relative mt-3">
            {/* Interactive Tooltip Banner */}
            <div className="mb-1 flex h-6 items-center justify-between text-xs">
              {activeHoverPoint ? (
                <div className="flex items-center gap-2 truncate">
                  <span className="rounded bg-[#111827] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FFFFFF]">
                    {activeHoverPoint.label} · {activeHoverPoint.score}%
                  </span>
                  <span className="truncate font-medium text-[#111827]">
                    {activeHoverPoint.title}
                  </span>
                </div>
              ) : (
                <span className="text-[11px] text-[#71717A]">
                  Hover any day to inspect score boost
                </span>
              )}
              <span className="shrink-0 font-mono text-[11px] text-[#1D4ED8]">
                Day {completedDays}/{totalDays}
              </span>
            </div>

            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="h-44 w-full overflow-visible"
              role="img"
              aria-label="7-day sprint match trajectory chart"
            >
              <defs>
                <linearGradient id="sprintAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[0, 50, 100].map((tick) => {
                const y = getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="#E4E4E7"
                      strokeDasharray={tick === 0 ? undefined : "3 3"}
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-[#71717A] font-mono text-[9px]"
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {/* Projected gradient fill */}
              <path d={fullAreaD} fill="url(#sprintAreaGrad)" />

              {/* Projected dashed curve */}
              <path
                d={fullPathD}
                fill="none"
                stroke="#93C5FD"
                strokeWidth="2"
                strokeDasharray="4 4"
              />

              {/* Reached solid curve */}
              {reachedPoints.length > 1 && (
                <path
                  d={reachedPathD}
                  fill="none"
                  stroke="#0F766E"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              )}

              {/* Data nodes */}
              {trajectoryPoints.map((pt) => {
                const cx = getX(pt.day);
                const cy = getY(pt.score);
                const isHovered = hoveredDay === pt.day;
                return (
                  <g
                    key={pt.day}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredDay(pt.day)}
                    onMouseLeave={() => setHoveredDay(null)}
                  >
                    {/* Invisible hit area */}
                    <circle cx={cx} cy={cy} r="14" fill="transparent" />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 5.5 : 4}
                      fill={pt.reached ? "#0F766E" : "#FFFFFF"}
                      stroke={pt.reached ? "#0F766E" : "#1D4ED8"}
                      strokeWidth="2"
                      className="transition-all"
                    />
                    <text
                      x={cx}
                      y={chartH - 6}
                      textAnchor="middle"
                      className={cn(
                        "font-mono text-[9px]",
                        isHovered
                          ? "fill-[#111827] font-semibold"
                          : "fill-[#71717A]"
                      )}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          /* Role Comparison Horizontal Bar Chart */
          <div className="mt-4 flex flex-1 flex-col justify-center space-y-3">
            {analyzedRoles.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#71717A]">
                Add a target role to compare match scores.
              </p>
            ) : (
              analyzedRoles.map((role) => {
                const isHovered = hoveredRoleId === role.id;
                return (
                  <div
                    key={role.id}
                    onMouseEnter={() => setHoveredRoleId(role.id)}
                    onMouseLeave={() => setHoveredRoleId(null)}
                    className="space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-[#111827]">
                        {role.company_name}{" "}
                        <span className="font-normal text-[#71717A]">
                          · {role.job_title}
                        </span>
                      </span>
                      <span className="ml-2 shrink-0 font-mono text-xs font-semibold text-[#0F766E]">
                        {role.match_score}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F4F4F5]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          isHovered ? "bg-[#111827]" : "bg-[#0F766E]"
                        )}
                        style={{
                          width: `${Math.min(100, Math.max(4, role.match_score))}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
