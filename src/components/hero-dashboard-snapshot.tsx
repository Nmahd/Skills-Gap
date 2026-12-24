"use client";

import { useState } from "react";
import {
  Check,
  Flame,
  FolderGit2,
  Layers,
  LayoutDashboard,
  Target,
  TrendingUp,
  BarChart3,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SPRINT_POINTS = [
  { day: 0, label: "Start", score: 38, reached: true, title: "Baseline JD Match" },
  { day: 1, label: "D1", score: 47, reached: true, title: "Postgres RLS schema" },
  { day: 2, label: "D2", score: 56, reached: true, title: "JWT claims & middleware" },
  { day: 3, label: "D3", score: 65, reached: true, title: "Zod schema validation" },
  { day: 4, label: "D4", score: 74, reached: true, title: "Rate-limited API route" },
  { day: 5, label: "D5", score: 86, reached: true, title: "Integration test suite" },
  { day: 6, label: "D6", score: 93, reached: false, title: "CI pipeline & edge cases" },
  { day: 7, label: "D7", score: 100, reached: false, title: "Deploy live & prove gaps" },
] as const;

const ROLE_BARS = [
  { company: "Stripe", role: "Senior Backend Eng", score: 86 },
  { company: "Linear", role: "Product Engineer", score: 79 },
  { company: "Vercel", role: "Full-Stack DX", score: 92 },
] as const;

export function HeroDashboardSnapshot() {
  const [chartMode, setChartMode] = useState<"sprint" | "roles">("sprint");
  const [hoveredDay, setHoveredDay] = useState<number | null>(5);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const readiness = 86;
  const strokeDashoffset = circumference - (readiness / 100) * circumference;

  const chartW = 360;
  const chartH = 132;
  const padL = 26;
  const padR = 14;
  const padT = 14;
  const padB = 22;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const getX = (index: number) =>
    padL + (index / (SPRINT_POINTS.length - 1)) * plotW;
  const getY = (score: number) => padT + plotH - (score / 100) * plotH;

  const fullPathD = SPRINT_POINTS.map(
    (pt, i) => `${i === 0 ? "M" : "L"} ${getX(i).toFixed(1)} ${getY(pt.score).toFixed(1)}`
  ).join(" ");

  const reachedPoints = SPRINT_POINTS.filter((pt) => pt.reached);
  const reachedPathD = reachedPoints
    .map(
      (pt, i) =>
        `${i === 0 ? "M" : "L"} ${getX(pt.day).toFixed(1)} ${getY(pt.score).toFixed(1)}`
    )
    .join(" ");

  const areaD = `${fullPathD} L ${getX(SPRINT_POINTS.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${padL} ${(padT + plotH).toFixed(1)} Z`;

  const activePoint =
    SPRINT_POINTS.find((p) => p.day === hoveredDay) ?? SPRINT_POINTS[5];

  return (
    <div className="relative mt-14 pb-6 lg:mt-18">
      {/* Warm Burnt-Orange Ambient Stage Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-6 -top-8 bottom-2 -z-10 rounded-[44px] bg-[radial-gradient(ellipse_at_center,rgba(234,88,12,0.18)_0%,rgba(251,146,60,0.09)_42%,rgba(250,249,246,0)_74%)] blur-2xl"
      />

      {/* 3D Floating Pop-Out Depth Badge (Top Right) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-5 right-6 z-20 hidden items-center gap-2.5 rounded-2xl border border-[#EA580C]/25 bg-[#101828] px-4 py-2.5 text-[#FAF9F6] shadow-[0_18px_36px_-10px_rgba(194,65,12,0.45)] lg:flex"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#C2410C] text-[#FFFFFF]">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-[#FAF9F6]/65">
            Live Sprint Lift
          </p>
          <p className="text-xs font-bold text-[#FFFFFF]">
            +48% Readiness · 38% → 86%
          </p>
        </div>
      </div>

      {/* 3D Floating Pop-Out Depth Badge (Bottom Left) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1 left-8 z-20 hidden items-center gap-2.5 rounded-2xl border border-[#FED7AA] bg-[#FFFFFF]/95 px-4 py-2.5 shadow-[0_18px_38px_-12px_rgba(16,24,40,0.22)] backdrop-blur-sm lg:flex"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#C2410C]">
          <Check className="h-4 w-4" strokeWidth={2.5} />
        </span>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#C2410C]">
            Auto-Proven Milestone
          </p>
          <p className="text-xs font-bold text-[#101828]">
            PostgreSQL RLS · Verified on Day 05
          </p>
        </div>
      </div>

      {/* 3D Perspective Stage */}
      <div className="[perspective:1800px]">
        <div className="transform-gpu overflow-hidden rounded-[26px] border border-[#E4E4E7] border-b-[6px] border-b-[#101828] bg-[#FFFFFF] shadow-[0_38px_72px_-24px_rgba(16,24,40,0.32),0_14px_32px_-12px_rgba(194,65,12,0.18)] transition-transform duration-700 ease-out lg:[transform:rotateX(9deg)_rotateY(-4deg)_rotateZ(0.4deg)] lg:hover:[transform:rotateX(0deg)_rotateY(0deg)_rotateZ(0deg)_translateY(-6px)]">
          {/* Top Metallic Gloss Highlight */}
          <div
            aria-hidden="true"
            className="h-1 w-full bg-gradient-to-r from-[#101828] via-[#C2410C] to-[#FB923C]"
          />

          {/* Browser Chrome Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] bg-[#FAF9F6] px-4 py-2.5 sm:px-5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#C2410C]/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#FB923C]/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#E4E4E7]" />
              <span className="ml-2 hidden rounded-md border border-[#E4E4E7] bg-[#FFFFFF] px-2.5 py-0.5 text-[11px] font-medium text-[#52525B] sm:inline-block">
                app.skillgap.dev/dashboard
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-2.5 py-0.5 text-[11px] font-semibold text-[#C2410C]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C2410C]" />
                Interactive 3D Workspace Preview
              </span>
              <span className="hidden text-[11px] text-[#71717A] md:inline">
                alex.chen@devmail.io
              </span>
            </div>
          </div>

          {/* App Shell Split: Sidebar + Main Dashboard */}
          <div className="grid lg:grid-cols-12">
            {/* Left Miniature Sidebar */}
            <aside className="hidden flex-col justify-between border-r border-[#E4E4E7] bg-[#FFFFFF] p-4 lg:col-span-3 lg:flex">
              <div>
                {/* Fake Demo Identity */}
                <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#101828] text-xs font-bold text-[#FAF9F6]">
                    AC
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#111827]">
                      Alex Chen
                    </p>
                    <p className="truncate text-[10px] text-[#71717A]">
                      alex.chen@devmail.io
                    </p>
                  </div>
                </div>

                <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-widest text-[#71717A]">
                  Home
                </p>
                <div className="flex items-center justify-between rounded-lg bg-[#101828] px-2.5 py-2 text-xs font-medium text-[#FFFFFF]">
                  <span className="flex items-center gap-2">
                    <LayoutDashboard className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Overview
                  </span>
                  <span className="rounded bg-[#C2410C] px-1.5 py-0.5 text-[10px] font-semibold text-[#FFFFFF]">
                    86%
                  </span>
                </div>

                <p className="mt-4 mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-widest text-[#71717A]">
                  Your Journey
                </p>
                <div className="space-y-1">
                  {[
                    { label: "Skills", badge: "14", icon: Layers, done: true },
                    { label: "Target Roles", badge: "3", icon: Target, done: true },
                    { label: "Active Sprint", badge: "5/7", icon: Flame, done: false, active: true },
                    { label: "Proof Portfolio", badge: "2", icon: FolderGit2, done: true },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className={cn(
                          "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium",
                          item.active
                            ? "bg-[#FFF7ED] text-[#101828] ring-1 ring-[#FED7AA]"
                            : "text-[#52525B]"
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={cn(
                              "flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold",
                              item.done
                                ? "bg-[#C2410C] text-[#FFFFFF]"
                                : "bg-[#101828] text-[#FFFFFF]"
                            )}
                          >
                            {item.done ? (
                              <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                            ) : (
                              <Icon className="h-2.5 w-2.5" strokeWidth={2} />
                            )}
                          </span>
                          {item.label}
                        </span>
                        <span className="text-[10px] font-semibold text-[#71717A]">
                          {item.badge}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Readiness Mini-Meter */}
              <div className="mt-5 rounded-xl border border-[#FED7AA]/70 bg-[#FFF7ED]/70 p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#52525B]">Avg Readiness</span>
                  <span className="font-bold text-[#C2410C]">86%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#FED7AA]/60">
                  <div className="h-full w-[86%] rounded-full bg-gradient-to-r from-[#C2410C] to-[#FB923C]" />
                </div>
                <p className="mt-1.5 text-[10px] text-[#71717A]">
                  2 days left on Stripe sprint
                </p>
              </div>
            </aside>

            {/* Right Main Workspace Area */}
            <div className="bg-[#FAF9F6]/75 p-4 sm:p-5 lg:col-span-9">
              {/* Next Best Action Compact Banner */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFF7ED] text-[#C2410C]">
                    <Flame className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-[#101828]">
                        Next Best Action · Day 06 of 07
                      </p>
                      <span className="rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[10px] font-semibold text-[#C2410C]">
                        1 gap left
                      </span>
                    </div>
                    <p className="text-[11px] text-[#52525B]">
                      Finish CI edge-case checks on Multi-Tenant Audit Log API to lock in 100% readiness.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#101828] px-3 py-1.5 text-[11px] font-semibold text-[#FFFFFF]">
                  Resume Sprint
                  <ArrowUpRight className="h-3 w-3 text-[#FB923C]" />
                </span>
              </div>

              {/* Two Interactive SVG Graphs */}
              <div className="grid gap-4 md:grid-cols-12">
                {/* Left Card: Readiness Gauge + Stacked Coverage */}
                <div className="flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-4 md:col-span-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-[#101828]">
                        Readiness Score
                      </p>
                      <p className="text-[11px] text-[#71717A]">
                        Matched vs. open gaps
                      </p>
                    </div>
                    <span className="rounded-md bg-[#FFF7ED] px-2 py-0.5 text-[10px] font-semibold text-[#C2410C]">
                      +48% lift
                    </span>
                  </div>

                  <div className="my-3 flex items-center gap-4">
                    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                      <svg
                        className="h-24 w-24 -rotate-90"
                        viewBox="0 0 108 108"
                        aria-label="Readiness score 86 percent"
                      >
                        <defs>
                          <linearGradient id="orangeGaugeGrad" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#C2410C" />
                            <stop offset="100%" stopColor="#FB923C" />
                          </linearGradient>
                        </defs>
                        <circle
                          cx="54"
                          cy="54"
                          r={radius}
                          fill="none"
                          stroke="#F4F4F5"
                          strokeWidth="9"
                        />
                        <circle
                          cx="54"
                          cy="54"
                          r={radius}
                          fill="none"
                          stroke="url(#orangeGaugeGrad)"
                          strokeWidth="9"
                          strokeLinecap="round"
                          strokeDasharray={circumference}
                          strokeDashoffset={strokeDashoffset}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-lg font-bold text-[#101828]">
                          86%
                        </span>
                        <span className="text-[9px] font-medium uppercase tracking-wider text-[#71717A]">
                          Ready
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 space-y-2 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-[#52525B]">
                          <span className="h-2 w-2 rounded-full bg-[#101828]" />
                          Matched
                        </span>
                        <span className="font-semibold text-[#101828]">11</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-[#52525B]">
                          <span className="h-2 w-2 rounded-full bg-[#C2410C]" />
                          Proven
                        </span>
                        <span className="font-semibold text-[#101828]">4</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-[#52525B]">
                          <span className="h-2 w-2 rounded-full bg-[#FDBA74]" />
                          Open Gaps
                        </span>
                        <span className="font-semibold text-[#C2410C]">1</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#F4F4F5]">
                      <div className="h-full w-[64%] bg-[#101828]" />
                      <div className="h-full w-[24%] bg-[#C2410C]" />
                      <div className="h-full w-[12%] bg-[#FDBA74]" />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#71717A]">
                      <span>16 JD requirements</span>
                      <span>+14% unlockable</span>
                    </div>
                  </div>
                </div>

                {/* Right Card: 7-Day Match Growth Curve / By Role Toggle */}
                <div className="flex flex-col justify-between rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] p-4 md:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#101828]">
                        {chartMode === "sprint"
                          ? "7-Day Match Growth Curve"
                          : "Match Score by Target Role"}
                      </p>
                      <p className="text-[11px] text-[#71717A]">
                        {chartMode === "sprint"
                          ? `Stripe Backend · ${activePoint.label}: ${activePoint.score}% (${activePoint.title})`
                          : "3 active roles tracked in workspace"}
                      </p>
                    </div>

                    <div className="inline-flex rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] p-0.5 text-[10px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setChartMode("sprint")}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors",
                          chartMode === "sprint"
                            ? "bg-[#FFFFFF] text-[#101828] shadow-xs"
                            : "text-[#71717A] hover:text-[#101828]"
                        )}
                      >
                        <TrendingUp className="h-3 w-3 text-[#C2410C]" />
                        Sprint
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartMode("roles")}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors",
                          chartMode === "roles"
                            ? "bg-[#FFFFFF] text-[#101828] shadow-xs"
                            : "text-[#71717A] hover:text-[#101828]"
                        )}
                      >
                        <BarChart3 className="h-3 w-3 text-[#C2410C]" />
                        By Role
                      </button>
                    </div>
                  </div>

                  {chartMode === "sprint" ? (
                    <div className="mt-2">
                      <svg
                        viewBox={`0 0 ${chartW} ${chartH}`}
                        className="h-32 w-full overflow-visible"
                        role="img"
                        aria-label="7-day match score growth from 38% to 100%"
                      >
                        <defs>
                          <linearGradient id="heroOrangeFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#EA580C" stopOpacity="0.24" />
                            <stop offset="100%" stopColor="#EA580C" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>

                        {[25, 50, 75, 100].map((tick) => {
                          const y = getY(tick);
                          return (
                            <g key={tick}>
                              <line
                                x1={padL}
                                y1={y}
                                x2={chartW - padR}
                                y2={y}
                                stroke="#E4E4E7"
                                strokeDasharray="3 3"
                                strokeWidth="1"
                              />
                              <text
                                x={padL - 6}
                                y={y + 3}
                                textAnchor="end"
                                className="fill-[#A1A1AA] text-[9px]"
                              >
                                {tick}
                              </text>
                            </g>
                          );
                        })}

                        <path d={areaD} fill="url(#heroOrangeFill)" />

                        <path
                          d={fullPathD}
                          fill="none"
                          stroke="#D4D4D8"
                          strokeDasharray="4 4"
                          strokeWidth="2"
                        />

                        <path
                          d={reachedPathD}
                          fill="none"
                          stroke="#C2410C"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />

                        {SPRINT_POINTS.map((pt, idx) => {
                          const cx = getX(idx);
                          const cy = getY(pt.score);
                          const isActive = hoveredDay === pt.day;
                          return (
                            <g
                              key={pt.day}
                              className="cursor-pointer"
                              onMouseEnter={() => setHoveredDay(pt.day)}
                              onClick={() => setHoveredDay(pt.day)}
                            >
                              <circle
                                cx={cx}
                                cy={cy}
                                r={isActive ? 5.5 : 3.5}
                                fill={pt.reached ? "#C2410C" : "#FFFFFF"}
                                stroke={pt.reached ? "#FFFFFF" : "#A1A1AA"}
                                strokeWidth="2"
                              />
                              <text
                                x={cx}
                                y={chartH - 5}
                                textAnchor="middle"
                                className={cn(
                                  "text-[9px]",
                                  isActive
                                    ? "fill-[#101828] font-bold"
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
                    <div className="mt-3 space-y-2.5">
                      {ROLE_BARS.map((item) => (
                        <div key={item.company} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-[#101828]">
                              {item.company}{" "}
                              <span className="font-normal text-[#71717A]">
                                · {item.role}
                              </span>
                            </span>
                            <span className="font-semibold text-[#C2410C]">
                              {item.score}%
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4F4F5]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#C2410C] to-[#FB923C] transition-all duration-300"
                              style={{ width: `${item.score}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
