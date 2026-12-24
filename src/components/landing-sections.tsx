"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface BenefitTab {
  number: string;
  title: string;
  description: string;
  messages: {
    sender: "mentor" | "user";
    text: string;
  }[];
}

const BENEFIT_TABS: readonly BenefitTab[] = [
  {
    number: "01.",
    title: "Honest Skill Diff",
    description:
      "Reads your real resume or GitHub against a target job post and splits what you already have from what blocks your application.",
    messages: [
      {
        sender: "mentor",
        text: "I compared your profile against the Stripe Backend JD. You match 11 of 14 requirements, but 3 critical gaps stand out.",
      },
      {
        sender: "user",
        text: "Which gap should I close first so I can talk about it in next week's screen?",
      },
      {
        sender: "mentor",
        text: "Start with PostgreSQL Row-Level Security. Your resume shows SQL queries, not multi-tenant isolation policies.",
      },
      {
        sender: "user",
        text: "Got it. Spin up a 7-day build plan that covers RLS and strict Zod validation together.",
      },
    ],
  },
  {
    number: "02.",
    title: "7-Day Build Sprints",
    description:
      "Skips generic todo apps. Gives you a daily build checklist sized for one focused week so you actually finish and ship.",
    messages: [
      {
        sender: "mentor",
        text: "Your 7-day sprint is ready: Multi-Tenant Audit Log API. Day 1 starts with Postgres schema and RLS tenant policies.",
      },
      {
        sender: "user",
        text: "Day 1 and Day 2 are checked off. What's the cleanest way to structure the Day 3 Zod payload check?",
      },
      {
        sender: "mentor",
        text: "Keep a strict schema at the route boundary and reject unknown keys before touching the database pool.",
      },
      {
        sender: "user",
        text: "Shipped the route tests. Checking off Day 3 now.",
      },
    ],
  },
  {
    number: "03.",
    title: "Auto-Proven Milestones",
    description:
      "Every completed day saves to PostgreSQL. Check off Day 7 and your missing skills flip to Proven automatically.",
    messages: [
      {
        sender: "mentor",
        text: "Day 7 milestone verified. Your linked gaps—PostgreSQL RLS and Zod API Validation—just flipped to Proven.",
      },
      {
        sender: "user",
        text: "How much did my match score move for the Stripe role?",
      },
      {
        sender: "mentor",
        text: "Your readiness jumped from 38% to 92%. Attach your GitHub repo and live URL to lock it into Proof Portfolio.",
      },
      {
        sender: "user",
        text: "Added both links. Ready for the technical interview.",
      },
    ],
  },
  {
    number: "04.",
    title: "Context-Aware Mentor",
    description:
      "Knows your exact stack, open gaps, and active sprint day—so answers stay grounded in the repo you are actually writing.",
    messages: [
      {
        sender: "mentor",
        text: "Walk me through why you chose composite indexes on (tenant_id, created_at) for your audit log table.",
      },
      {
        sender: "user",
        text: "Most queries filter by tenant first and sort newest-first, so the index avoids sequential scans under load.",
      },
      {
        sender: "mentor",
        text: "Clean answer. Mention how your RLS policy uses (select auth.uid()) to avoid per-row re-evaluation.",
      },
      {
        sender: "user",
        text: "Adding that exact note to my interview defense sheet.",
      },
    ],
  },
];

const PROOF_STEPS = [
  {
    step: "01",
    label: "Paste any target JD",
    note: "Honest match vs. missing gaps in seconds",
  },
  {
    step: "02",
    label: "Build 7 daily milestones",
    note: "One focused repo aimed at real hiring bars",
  },
  {
    step: "03",
    label: "Flip gaps to Proven",
    note: "Auto-verified readiness + 5 interview Q&As",
  },
] as const;

export function EditorialProofBanner() {
  return (
    <div className="relative overflow-hidden rounded-[30px] border border-[#E4E4E7] bg-[#101828] shadow-[0_24px_60px_-24px_rgba(16,24,40,0.3)]">
      <Image
        src="/images/showcase-sprint.jpg"
        alt="Software engineer building a 7-day proof-of-work project at a sunlit desk"
        width={1280}
        height={720}
        className="aspect-[16/10] w-full object-cover sm:aspect-[21/10]"
      />

      {/* Warm Editorial Charcoal & Burnt-Orange Bottom Scrim (Non-clickable) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101828]/92 via-[#101828]/35 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-r from-[#C2410C]/35 via-transparent to-[#EA580C]/25"
      />

      {/* Top Left Editorial Tag */}
      <div className="absolute top-5 left-5 hidden items-center gap-2 rounded-full border border-[#FFFFFF]/20 bg-[#101828]/70 px-3.5 py-1.5 text-[11px] font-semibold text-[#FAF9F6] backdrop-blur-md sm:inline-flex">
        <span className="h-2 w-2 rounded-full bg-[#FB923C]" />
        Real Code Over 40-Hour Courses
      </div>

      {/* Bottom Editorial Story Overlay */}
      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
        <div className="max-w-2xl">
          <h3 className="text-xl font-bold leading-tight tracking-tight text-[#FFFFFF] sm:text-3xl">
            One week. One real repo. Zero guesswork.
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#FAF9F6]/80 sm:text-sm">
            Stop guessing what hiring managers want to see on your GitHub. Turn
            missing skills from a live job post into shipped code you can defend
            in technical screens.
          </p>
        </div>

        {/* 3 Non-Clickable Frosted Step Cards */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {PROOF_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-[#FFFFFF]/15 bg-[#101828]/65 px-4 py-3 backdrop-blur-md"
            >
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#C2410C] px-1.5 py-0.5 text-[10px] font-bold text-[#FFFFFF]">
                  {item.step}
                </span>
                <span className="text-xs font-bold text-[#FFFFFF]">
                  {item.label}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[#FAF9F6]/75">
                {item.note}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WhyChooseSkillGapSection({
  primaryHref,
}: {
  primaryHref: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = BENEFIT_TABS[activeIndex];

  return (
    <section
      id="why-skillgap"
      className="scroll-mt-20 border-t border-[#E4E4E7] py-16 lg:py-24"
    >
      <div className="grid items-center gap-12 lg:grid-cols-12">
        {/* Left Column: Pill + Heading + Interactive 01-04 List */}
        <div className="lg:col-span-5">
          <div className="inline-flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C2410C] px-3 py-1 text-xs font-semibold text-[#FFFFFF]">
              <Sparkles className="h-3 w-3" />
              Benefits
            </span>
            <span className="text-xs font-medium text-[#52525B]">
              Built for working engineers
            </span>
          </div>

          <h2 className="mt-4 text-3xl font-bold leading-[1.12] tracking-tight text-[#101828] sm:text-4xl">
            Why Engineers Choose{" "}
            <span className="text-[#C2410C]">SkillGap</span>
          </h2>

          <div className="mt-8 divide-y divide-[#E4E4E7]">
            {BENEFIT_TABS.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.number}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className="group relative block w-full py-4 text-left transition-colors focus:outline-none"
                >
                  <div className="flex items-baseline gap-2.5">
                    <span
                      className={cn(
                        "text-sm font-bold transition-colors",
                        isActive
                          ? "text-[#C2410C]"
                          : "text-[#A1A1AA] group-hover:text-[#52525B]"
                      )}
                    >
                      {item.number}
                    </span>
                    <span
                      className={cn(
                        "text-base font-bold transition-colors sm:text-lg",
                        isActive
                          ? "text-[#101828]"
                          : "text-[#71717A] group-hover:text-[#101828]"
                      )}
                    >
                      {item.title}
                    </span>
                  </div>
                  <p
                    className={cn(
                      "mt-1.5 pl-7 text-xs leading-relaxed transition-colors sm:text-sm",
                      isActive ? "text-[#52525B]" : "text-[#A1A1AA]"
                    )}
                  >
                    {item.description}
                  </p>

                  {/* Active bottom burnt-orange highlight line */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute bottom-0 left-0 h-0.5 bg-[#C2410C] transition-all duration-300",
                      isActive ? "w-24 opacity-100" : "w-0 opacity-0"
                    )}
                  />
                </button>
              );
            })}
          </div>

          <div className="mt-8">
            <Link
              href={primaryHref}
              className="group inline-flex items-center gap-3 rounded-full bg-[#101828] py-2 pr-2 pl-5 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1E293B]"
            >
              Open the Studio
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C2410C] text-[#FFFFFF] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </div>

        {/* Right Column: Warm Orange Glowing Orb + Live Mentor Thread */}
        <div className="lg:col-span-7">
          <div className="relative overflow-hidden rounded-[30px] border border-[#E4E4E7] bg-[#FDF8F4] p-6 sm:p-10">
            {/* Soft Glowing Burnt-Orange Aura Orb behind chat bubbles */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(234,88,12,0.30)_0%,rgba(251,146,60,0.20)_45%,rgba(255,255,255,0)_72%)] blur-xl sm:h-80 sm:w-80"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#C2410C]/20 bg-gradient-to-tr from-[#C2410C]/12 via-[#FB923C]/18 to-[#FED7AA]/20"
            />

            {/* Header Chip */}
            <div className="relative mb-6 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-[#FFFFFF]/90 px-3 py-1 text-[11px] font-semibold text-[#101828] backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-[#C2410C]" />
                {current.number} {current.title}
              </span>
              <span className="rounded-full bg-[#FFFFFF]/85 px-2.5 py-1 text-[10px] font-semibold text-[#C2410C] backdrop-blur-sm">
                Context-Synced
              </span>
            </div>

            {/* Chat Bubbles */}
            <div className="relative space-y-4">
              {current.messages.map((msg, i) => {
                const isMentor = msg.sender === "mentor";
                return (
                  <div
                    key={`${current.number}-${i}`}
                    className={cn(
                      "flex items-start gap-2.5",
                      isMentor ? "justify-start" : "justify-end"
                    )}
                  >
                    {isMentor && (
                      <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#C2410C] text-[10px] font-bold text-[#FFFFFF] shadow-xs">
                        SG
                      </span>
                    )}

                    <div
                      className={cn(
                        "max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-sm sm:text-[13px]",
                        isMentor
                          ? "rounded-tl-sm border border-[#E4E4E7] bg-[#FFFFFF]/95 text-[#101828] backdrop-blur-sm"
                          : "rounded-tr-sm bg-[#101828] text-[#FAF9F6]"
                      )}
                    >
                      {msg.text}
                    </div>

                    {!isMentor && (
                      <Image
                        src="/images/avatar-builder-2.jpg"
                        alt="Engineer avatar"
                        width={28}
                        height={28}
                        className="mt-1 h-7 w-7 shrink-0 rounded-full border border-[#FFFFFF] object-cover shadow-xs"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bottom Verification Strip */}
            <div className="relative mt-6 flex items-center justify-between rounded-xl border border-[#E4E4E7]/80 bg-[#FFFFFF]/85 px-4 py-2.5 text-[11px] text-[#52525B] backdrop-blur-sm">
              <span className="flex items-center gap-1.5 font-medium text-[#101828]">
                <Check className="h-3.5 w-3.5 text-[#C2410C]" strokeWidth={2.5} />
                Synced with your saved skills & active JD
              </span>
              <span className="font-semibold text-[#C2410C]">Live in Studio</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
