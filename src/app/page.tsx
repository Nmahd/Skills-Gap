import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  FolderGit2,
  MessageSquareCode,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { SkillGapLogo } from "@/components/skillgap-logo";
import {
  LandingFaqAccordion,
  LandingNav,
} from "@/components/landing-interactions";
import { LandingChatbot } from "@/components/landing-chatbot";
import { HeroDashboardSnapshot } from "@/components/hero-dashboard-snapshot";
import {
  ShowcaseVideoBanner,
  WhyChooseSkillGapSection,
} from "@/components/landing-sections";

const INSIGHT_ROWS = [
  {
    icon: Target,
    title: "Exact Skill Diff",
    detail: "Splits matched skills from Critical, Important, and Bonus gaps.",
  },
  {
    icon: BarChart3,
    title: "Daily Sprint Tracking",
    detail: "Saves Day 1 through Day 7 milestones in PostgreSQL as you build.",
  },
  {
    icon: MessageSquareCode,
    title: "Interview Defense Prep",
    detail: "Generates five project-specific technical questions around your repo.",
  },
];

const FAQS = [
  {
    q: "How does LinkedIn import work if I don't want to type my skills manually?",
    a: "Open your LinkedIn profile, click More → Save to PDF, and drop that file into onboarding or Skill Inventory. You can also paste your public GitHub profile link or upload a regular PDF or DOCX resume.",
  },
  {
    q: "Is this another resume rewriter?",
    a: "No. Rewriting bullet points falls apart the moment a hiring manager asks you to whiteboard a system you never built. SkillGap shows what is missing and gives you a 7-day project to build and prove it.",
  },
  {
    q: "What happens when I finish all 7 days of a sprint?",
    a: "Each checked milestone updates your sprint progress in the database. Once Day 7 is checked, the linked skill gaps flip to Proven and your match score updates to reflect the shipped work.",
  },
  {
    q: "How does the Engineering Mentor know what I am working on?",
    a: "When you open the Mentor drawer inside a job workspace, the server loads your saved skills, that role's missing gaps, your generated project, and which days you finished—so answers stay tied to your code.",
  },
];

export default async function LandingPage() {
  const user = await getAuthenticatedUser();
  const primaryHref = user ? "/dashboard" : "/auth?mode=signup";

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#101828]">
      {/* Minimal Editorial Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-[#FAF9F6]/90 backdrop-blur-sm">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-6">
          <Link href="/" aria-label="SkillGap Home">
            <SkillGapLogo size="md" />
          </Link>

          <LandingNav />

          <div className="flex items-center gap-3">
            {!user && (
              <Link
                href="/auth"
                className="hidden text-sm font-medium text-[#52525B] transition-colors hover:text-[#101828] sm:inline-block"
              >
                Sign in
              </Link>
            )}
            <Link
              href={primaryHref}
              className="group inline-flex items-center gap-2 rounded-full bg-[#C2410C] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] transition-all duration-200 hover:bg-[#9A3412] active:scale-[0.98]"
            >
              {user ? "Open Studio" : "Start Free"}
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={1.75}
              />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6">
        {/* HERO SECTION — Untouched Core Editorial Layout + Creative Live Dashboard Snapshot */}
        <section className="relative pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy Column */}
            <div className="animate-fade-up lg:col-span-7">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-[#FFFFFF] px-3.5 py-1 text-xs font-medium text-[#52525B]">
                <span className="h-2 w-2 rounded-full bg-[#0F766E]" />
                Editorial Career Studio · Built for Proof-of-Work
              </div>

              <h1 className="text-4xl font-bold leading-[1.05] tracking-[-0.035em] text-[#101828] sm:text-5xl lg:text-[3.65rem]">
                YOUR{" "}
                <span className="mx-1 inline-flex items-center align-middle">
                  <Image
                    src="/images/avatar-builder-1.jpg"
                    alt="Software engineer profile"
                    width={48}
                    height={48}
                    className="h-10 w-10 rounded-full border-2 border-[#FAF9F6] object-cover shadow-xs sm:h-12 sm:w-12"
                  />
                  <Image
                    src="/images/avatar-builder-2.jpg"
                    alt="Product engineer profile"
                    width={48}
                    height={48}
                    className="-ml-2.5 h-10 w-10 rounded-full border-2 border-[#FAF9F6] object-cover shadow-xs sm:h-12 sm:w-12"
                  />
                </span>{" "}
                SHORTEST PATH FROM SKILL GAP TO PROOF.
              </h1>

              <p className="mt-6 max-w-lg text-base leading-relaxed text-[#52525B] sm:text-lg">
                Stop tweaking resume adjectives and hoping for callbacks. Paste
                a real job description, see the exact skills you are missing,
                and ship a focused 7-day project that proves you can do the job.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href={primaryHref}
                  className="group inline-flex items-center gap-2 rounded-full bg-[#C2410C] px-6 py-3 text-sm font-semibold text-[#FAF9F6] transition-all duration-200 hover:bg-[#9A3412] active:scale-[0.98]"
                >
                  {user ? "Go to Command Center" : "MAP YOUR FIRST JD"}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    strokeWidth={1.75}
                  />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E4E7] bg-[#FFFFFF] px-5 py-3 text-sm font-medium text-[#101828] transition-all duration-200 hover:border-[#101828] active:scale-[0.98]"
                >
                  See how it works
                </a>
              </div>
            </div>

            {/* Right Editorial Visual Card + Overlapping Dark Metric Card */}
            <div className="animate-fade-up-delay relative lg:col-span-5">
              {/* Architectural Connector Lines (Desktop) */}
              <div
                aria-hidden="true"
                className="pointer-events-none hidden lg:block"
              >
                <div className="absolute -left-16 bottom-12 h-24 w-16 rounded-tl-2xl border-t border-l border-[#101828]/20" />
                <div className="absolute -right-6 bottom-6 h-20 w-8 rounded-tr-2xl border-t border-r border-[#101828]/20" />
              </div>

              {/* Main Editorial Studio Portrait Frame */}
              <div className="relative overflow-hidden rounded-3xl border border-[#E4E4E7] bg-[#FFFFFF] shadow-[0_20px_50px_-28px_rgba(16,24,40,0.22)]">
                <Image
                  src="/images/hero-builder.jpg"
                  alt="Software engineer building a 7-day proof-of-work project"
                  width={640}
                  height={800}
                  priority
                  className="aspect-[4/4.3] w-full object-cover object-top"
                />

                {/* Subtle Crisp Status Pill anchored bottom-left */}
                <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between rounded-2xl border border-[#E4E4E7] bg-[#FFFFFF]/95 px-4 py-2.5 backdrop-blur-xs">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
                      Active 7-Day Proof
                    </p>
                    <p className="text-xs font-bold text-[#101828]">
                      Senior Product Engineer · 3 Gaps Closed
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#F0FDFA] px-2.5 py-1 text-[11px] font-semibold text-[#0F766E]">
                    Day 05 / 07
                  </span>
                </div>
              </div>

              {/* Floating Dark Charcoal Metric Card */}
              <div className="mt-4 rounded-2xl bg-[#101828] p-4 text-[#FAF9F6] shadow-sm transition-transform duration-300 ease-out hover:-translate-y-1 sm:absolute sm:-top-7 sm:-right-5 sm:mt-0 sm:w-52">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#FAF9F6]/80">
                    Role Readiness
                  </span>
                  <TrendingUp
                    className="h-3.5 w-3.5 text-[#C2410C]"
                    strokeWidth={2}
                  />
                </div>
                <p className="mt-1 text-xl font-bold tracking-tight">
                  38% → 94%
                </p>

                {/* Crisp Readiness Curve SVG */}
                <svg
                  viewBox="0 0 180 54"
                  fill="none"
                  className="mt-2 h-12 w-full"
                  aria-hidden="true"
                >
                  <path
                    d="M6 42 C 32 40, 44 28, 70 31 C 96 34, 114 18, 138 14 C 154 11, 166 8, 174 6"
                    stroke="#FAF9F6"
                    strokeOpacity="0.85"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="114"
                    cy="22"
                    r="4.5"
                    fill="#C2410C"
                    stroke="#FAF9F6"
                    strokeWidth="1.5"
                  />
                </svg>

                <div className="mt-1 flex justify-between text-[10px] text-[#FAF9F6]/60">
                  <span>D1</span>
                  <span>D3</span>
                  <span className="font-semibold text-[#FAF9F6]">D5</span>
                  <span>D7</span>
                </div>
              </div>
            </div>
          </div>

          {/* CREATIVE LIVE DASHBOARD SNAPSHOT (Anchored inside Hero flow) */}
          <HeroDashboardSnapshot />
        </section>

        {/* SECTION 1 (REFERENCE STYLE): CENTER AURA FEATURE SHOWCASE */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-t border-[#E4E4E7] py-16 lg:py-24"
        >
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] px-3 py-1 text-xs font-semibold text-[#FFFFFF]">
                  <Sparkles className="h-3 w-3" />
                  Features
                </span>
                <span className="text-xs font-medium text-[#52525B]">
                  Built for real hiring bars
                </span>
              </div>

              <h2 className="mt-4 text-3xl font-bold leading-[1.1] tracking-tight text-[#101828] sm:text-4xl lg:text-[2.6rem]">
                <span className="text-[#0F766E]">Real Proof-of-Work</span>{" "}
                for Every Engineer
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-[#52525B] sm:text-base">
                Paste a real job post. SkillGap reads your actual background,
                points out what is missing, and builds a focused one-week plan
                you can ship.
              </p>
            </div>

            <Link
              href={primaryHref}
              className="group inline-flex items-center gap-3 rounded-full bg-[#101828] py-2 pr-2 pl-5 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1E293B]"
            >
              See the Studio
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0F766E] text-[#FFFFFF] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>

          {/* Center Glowing Portrait + Left/Right Floating Feature Cards */}
          <div className="relative mt-14 grid items-center gap-8 lg:grid-cols-12">
            {/* Left Floating Feature Card */}
            <div className="lg:col-span-4">
              <div className="relative rounded-2xl border border-[#E4E4E7] bg-[#FFFFFF] p-6 shadow-[0_14px_36px_-22px_rgba(16,24,40,0.16)]">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                  <Target className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <h3 className="mt-4 text-base font-bold text-[#101828]">
                  Skill Diff Engine
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52525B] sm:text-sm">
                  Reads your resume or GitHub against a target JD and flags the
                  exact missing skills holding back callbacks.
                </p>

                {/* Desktop Connector Arrow pointing right */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -right-8 hidden h-px w-8 bg-gradient-to-r from-[#0F766E]/40 to-[#0F766E] lg:block"
                >
                  <span className="absolute -top-1 right-0 h-2 w-2 rotate-45 border-t border-r border-[#0F766E]" />
                </div>
              </div>
            </div>

            {/* Center Portrait with Glowing Teal/Cyan Aura Ring */}
            <div className="relative mx-auto flex w-full max-w-[280px] items-center justify-center lg:col-span-4">
              {/* Outer Glowing Aura Ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-5 rounded-full bg-[radial-gradient(circle,rgba(20,184,166,0.38)_0%,rgba(56,189,248,0.22)_50%,rgba(250,249,246,0)_74%)] blur-xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2 rounded-[36px] border border-[#0F766E]/25 bg-gradient-to-tr from-[#0F766E]/15 via-[#2DD4BF]/25 to-[#38BDF8]/15"
              />

              <div className="relative overflow-hidden rounded-[28px] border-2 border-[#FFFFFF] bg-[#FFFFFF] shadow-[0_24px_48px_-20px_rgba(15,118,110,0.28)]">
                <Image
                  src="/images/avatar-builder-2.jpg"
                  alt="Engineer reviewing 7-day skill diff plan"
                  width={340}
                  height={420}
                  className="aspect-[3/3.6] w-full object-cover object-top"
                />

                {/* Top-left subtle studio label */}
                <div className="absolute top-3 left-3 rounded-full bg-[#101828]/75 px-2.5 py-1 text-[10px] font-semibold text-[#FFFFFF] backdrop-blur-sm">
                  Live Diff Session
                </div>

                {/* Bottom center live indicator pill */}
                <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#E4E4E7] bg-[#FFFFFF]/95 px-3 py-1 shadow-sm backdrop-blur-xs">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C2410C]" />
                  <span className="text-[10px] font-bold text-[#101828]">
                    3 Gaps → 1 Repo
                  </span>
                </div>
              </div>
            </div>

            {/* Right Floating Feature Card */}
            <div className="lg:col-span-4">
              <div className="relative rounded-2xl border border-[#E4E4E7] bg-[#FFFFFF] p-6 shadow-[0_14px_36px_-22px_rgba(16,24,40,0.16)]">
                {/* Desktop Connector Arrow pointing right */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -left-8 hidden h-px w-8 bg-gradient-to-r from-[#0F766E] to-[#0F766E]/40 lg:block"
                >
                  <span className="absolute -top-1 right-0 h-2 w-2 rotate-45 border-t border-r border-[#0F766E]" />
                </div>

                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0FDFA] text-[#0F766E]">
                  <FolderGit2 className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <h3 className="mt-4 text-base font-bold text-[#101828]">
                  Instant Build Plan
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52525B] sm:text-sm">
                  Clear daily milestones from Day 1 to Day 7. Finish the week
                  and your gaps flip to Proven automatically.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2 (REFERENCE STYLE): SPLIT "FROM JOB POST TO CLEAR PROOF" */}
        <section
          id="workspace"
          className="scroll-mt-20 border-t border-[#E4E4E7] py-16 lg:py-24"
        >
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy & 3 Icon Rows */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] px-3 py-1 text-xs font-semibold text-[#FFFFFF]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Readiness Intelligence
                </span>
                <span className="text-xs font-medium text-[#52525B]">
                  Built for real hiring
                </span>
              </div>

              <h2 className="mt-4 text-3xl font-bold leading-[1.12] tracking-tight text-[#101828] sm:text-4xl">
                From Job Post <br className="hidden sm:inline" />
                to <span className="text-[#0F766E]">Clear Proof</span>
              </h2>

              <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#52525B] sm:text-base">
                After every JD scan, you get a clean breakdown of what you
                already match and what needs proof. Build one focused project
                and track every closed gap with real numbers.
              </p>

              <div className="mt-7 space-y-4">
                {INSIGHT_ROWS.map((row) => {
                  const Icon = row.icon;
                  return (
                    <div key={row.title} className="flex items-start gap-3.5">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#0F766E]/15 bg-[#F0FDFA] text-[#0F766E]">
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-[#101828]">
                          {row.title}
                        </h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#52525B] sm:text-sm">
                          {row.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8">
                <Link
                  href={primaryHref}
                  className="group inline-flex items-center gap-3 rounded-full bg-[#101828] py-2 pr-2 pl-5 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1E293B]"
                >
                  Try with Your Own JD
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0F766E] text-[#FFFFFF] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </div>
            </div>

            {/* Right Studio Portrait + 2 Floating White Metric Cards */}
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-[30px] border border-[#E4E4E7] bg-gradient-to-b from-[#D5F3F1] via-[#E6F7F6] to-[#FFFFFF] p-3 shadow-[0_24px_60px_-28px_rgba(15,118,110,0.22)]">
                <div className="relative overflow-hidden rounded-[24px]">
                  <Image
                    src="/images/insights-engineer.jpg"
                    alt="Software engineer smiling after closing skill gaps"
                    width={640}
                    height={680}
                    className="aspect-[4/4.2] w-full object-cover object-top"
                  />

                  {/* Subtle teal bottom tint for card legibility */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#0F766E]/45 via-[#0F766E]/10 to-transparent"
                  />

                  {/* Two Floating Crisp White Stat Cards (Matching Reference) */}
                  <div className="absolute right-4 bottom-4 left-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-[#FFFFFF]/80 bg-[#FFFFFF]/95 p-4 shadow-md backdrop-blur-sm">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#52525B]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#0F766E]" />
                        Sprint Length
                      </div>
                      <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#101828]">
                        7 Days
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-[#0F766E]">
                        3 critical gaps closed
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#FFFFFF]/80 bg-[#FFFFFF]/95 p-4 shadow-md backdrop-blur-sm">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#52525B]">
                        <TrendingUp className="h-3.5 w-3.5 text-[#0F766E]" />
                        Avg Match Lift
                      </div>
                      <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#101828]">
                        +48%
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-[#0F766E]">
                        38% → 86% verified
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3 (REFERENCE STYLE): WIDE CINEMATIC SHOWCASE BANNER */}
        <section className="py-6 lg:py-10">
          <ShowcaseVideoBanner primaryHref={primaryHref} />
        </section>

        {/* SECTION 4 (REFERENCE STYLE): WHY ENGINEERS CHOOSE SKILLGAP (INTERACTIVE 01-04) */}
        <WhyChooseSkillGapSection primaryHref={primaryHref} />

        {/* SECTION 5: HONEST FAQ */}
        <section
          id="faq"
          className="scroll-mt-20 border-t border-[#E4E4E7] py-16 lg:py-20"
        >
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                Common questions
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#101828]">
                Straight answers, no fluff.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#52525B]">
                Everything you need to know before importing your skills and
                starting your first 7-day build.
              </p>
            </div>

            <div className="lg:col-span-8">
              <LandingFaqAccordion items={FAQS} />
            </div>
          </div>
        </section>

        {/* CLOSING CTA */}
        <section className="pb-20">
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#101828] px-8 py-12 text-[#FAF9F6] md:flex-row md:items-center md:px-12">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Pick one target role today. Ship the proof by next week.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#FAF9F6]/75">
                Import your resume or LinkedIn PDF, run an honest Skill Diff,
                and start Day 1 in under three minutes.
              </p>
            </div>

            <Link
              href={primaryHref}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#C2410C] px-6 py-3 text-sm font-semibold text-[#FAF9F6] transition-colors hover:bg-[#9A3412]"
            >
              {user ? "Open Your Studio" : "Get Started Free"}
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        </section>
      </main>

      {/* MINIMAL EDITORIAL FOOTER */}
      <footer className="border-t border-[#E4E4E7] bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 py-8 sm:flex-row sm:items-center">
          <SkillGapLogo size="sm" />
          <p className="text-xs text-[#52525B]">
            SkillGap Reverse-Mapper · Proof-of-work over resume buzzwords.
          </p>
        </div>
      </footer>

      <LandingChatbot />
    </div>
  );
}
