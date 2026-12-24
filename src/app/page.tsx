import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FolderGit2,
  MessageSquare,
  ShieldCheck,
  Target,
  TrendingUp,
} from "lucide-react";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { SkillGapLogo } from "@/components/skillgap-logo";

const BENTO_PILLARS = [
  {
    title: "Spot Missing Skills",
    body: "Upload your resume or LinkedIn PDF, paste a real job post, and see what matches versus what is holding you back.",
    pill: "Side-by-side Skill Diff Matrix",
    icon: Target,
    cardBg: "bg-[#EAECEF]",
    iconBg: "bg-[#101828] text-[#FAF9F6]",
  },
  {
    title: "Ship 7-Day Proof",
    body: "Skip generic todo apps. Get a focused one-week build plan aimed straight at the gaps recruiters actually screen for.",
    pill: "Daily milestones · auto-proven",
    icon: FolderGit2,
    cardBg: "bg-[#F5E4DA]",
    iconBg: "bg-[#C2410C] text-[#FAF9F6]",
  },
  {
    title: "Defend Every Choice",
    body: "Walk into technical screens ready with five project-specific questions, talking points, and a context-aware mentor.",
    pill: "Built around your real code",
    icon: MessageSquare,
    cardBg: "bg-[#E6DFD8]",
    iconBg: "bg-[#0F766E] text-[#FAF9F6]",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Bring your real baseline",
    description:
      "Upload your Resume or LinkedIn PDF (or link your public GitHub). SkillGap pulls your current skills and proficiency levels in seconds—no tedious form filling.",
    meta: "PDF, DOCX, GitHub API",
  },
  {
    step: "02",
    title: "Diff against a target role",
    description:
      "Paste any job description you actually want. Instead of a vague score, you get a clean split: skills you already have versus Critical, Important, and Bonus gaps.",
    meta: "Honest match score",
  },
  {
    step: "03",
    title: "Close the gap in one week",
    description:
      "Generate a 7-day portfolio project built around those exact missing skills. Check off each day as you build. Hit Day 7 and your gaps flip to Proven automatically.",
    meta: "Verifiable proof-of-work",
  },
];

const AUDIENCE_CARDS = [
  {
    role: "Engineers aiming a level up",
    headline: "Bridge the gap from mid-level to senior roles",
    detail:
      "Job posts ask for distributed caching, row-level security, or observability you haven't touched at work yet. Build one clean, defensible repo in seven days instead of guessing.",
  },
  {
    role: "Career switchers & self-taught builders",
    headline: "Replace buzzwords with shipped links",
    detail:
      "When your past job title doesn't match the role you want, recruiters look for proof. Show them a live URL and GitHub repo tailored directly to their stack.",
  },
  {
    role: "Graduates tired of silent rejections",
    headline: "Stop sending the same resume 100 times",
    detail:
      "Pick five real roles you care about, spot the repeating missing skills across them, and spend a focused week building something worth talking about in interviews.",
  },
];

const FAQS = [
  {
    q: "How does LinkedIn import work if I don't want to type my skills manually?",
    a: "Open your LinkedIn profile, click More → Save to PDF, and drop that file into onboarding or Skill Inventory. You can also paste your public GitHub profile link or upload a regular PDF/DOCX resume.",
  },
  {
    q: "Is this another resume rewriter?",
    a: "No. Rewriting bullet points doesn't help when a hiring manager asks you to whiteboard a system you've never built. SkillGap shows what is missing and gives you a concrete 7-day project to actually build and prove it.",
  },
  {
    q: "What happens when I finish all 7 days of a sprint?",
    a: "As you check off each milestone, your sprint progress updates in the database. Once Day 7 is checked, the linked skill gaps automatically flip to Proven and your match score updates to reflect the work you shipped.",
  },
  {
    q: "How does the Engineering Mentor know what I am working on?",
    a: "Whenever you open the Mentor drawer inside a job workspace, the server reads your saved skills, that role's missing gaps, your generated project, and which days you have finished—so answers stay specific to your build.",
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

          <nav className="hidden items-center gap-8 text-sm font-medium text-[#52525B] md:flex">
            <a
              href="#how-it-works"
              className="border-b-2 border-[#101828] pb-0.5 text-[#101828]"
            >
              How it works
            </a>
            <a
              href="#workspace"
              className="transition-colors hover:text-[#101828]"
            >
              Workspace
            </a>
            <a
              href="#who-its-for"
              className="transition-colors hover:text-[#101828]"
            >
              Who it&apos;s for
            </a>
            <a href="#faq" className="transition-colors hover:text-[#101828]">
              FAQ
            </a>
          </nav>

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
              className="inline-flex items-center gap-2 rounded-full bg-[#C2410C] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#9A3412]"
            >
              {user ? "Open Studio" : "Start Free"}
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6">
        {/* HERO SECTION — Asymmetric Editorial Layout + Floating Readiness Card */}
        <section className="relative pt-14 pb-12 lg:pt-20 lg:pb-16">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy Column */}
            <div className="lg:col-span-7">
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
                    width={46}
                    height={46}
                    className="h-10 w-10 rounded-full border-2 border-[#FAF9F6] object-cover sm:h-12 sm:w-12"
                  />
                  <Image
                    src="/images/avatar-builder-2.jpg"
                    alt="Product engineer profile"
                    width={46}
                    height={46}
                    className="-ml-2.5 h-10 w-10 rounded-full border-2 border-[#FAF9F6] object-cover sm:h-12 sm:w-12"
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
                  className="inline-flex items-center gap-2 rounded-full bg-[#C2410C] px-6 py-3 text-sm font-semibold text-[#FAF9F6] transition-colors hover:bg-[#9A3412]"
                >
                  {user ? "Go to Command Center" : "MAP YOUR FIRST JD"}
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
                <a
                  href="#workspace"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E4E7] bg-[#FFFFFF] px-5 py-3 text-sm font-medium text-[#101828] transition-colors hover:border-[#101828]"
                >
                  See how it works
                </a>
              </div>
            </div>

            {/* Right Editorial Visual Card + Overlapping Dark Metric Card */}
            <div className="relative lg:col-span-5">
              {/* Architectural Connector Lines (Desktop) */}
              <div
                aria-hidden="true"
                className="pointer-events-none hidden lg:block"
              >
                <div className="absolute -left-16 bottom-12 h-24 w-16 rounded-tl-2xl border-t border-l border-[#101828]/20" />
                <div className="absolute -right-6 bottom-6 h-20 w-8 rounded-tr-2xl border-t border-r border-[#101828]/20" />
              </div>

              {/* Main Editorial Studio Portrait Frame */}
              <div className="relative overflow-hidden rounded-3xl border border-[#E4E4E7] bg-[#FFFFFF]">
                <Image
                  src="/images/hero-builder.jpg"
                  alt="Software engineer building a 7-day proof-of-work project"
                  width={640}
                  height={800}
                  priority
                  className="aspect-[4/4.3] w-full object-cover object-top"
                />

                {/* Subtle Crisp Status Pill anchored bottom-left */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl border border-[#E4E4E7] bg-[#FFFFFF]/95 px-4 py-2.5 backdrop-blur-xs">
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

              {/* Floating Dark Charcoal Metric Card (Doctorala Signature) */}
              <div className="mt-4 rounded-2xl bg-[#101828] p-4 text-[#FAF9F6] shadow-sm sm:absolute sm:-top-7 sm:-right-5 sm:mt-0 sm:w-52">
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

          {/* 3-COLUMN BENTO CARDS (Directly below Hero, matching Doctorala structure) */}
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {BENTO_PILLARS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  href={primaryHref}
                  className={`group flex flex-col justify-between rounded-3xl p-6 transition-transform hover:-translate-y-0.5 ${item.cardBg}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-xl font-bold tracking-tight text-[#101828]">
                        {item.title}
                      </h2>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFFFFF] text-[#101828] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#52525B]">
                      {item.body}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center gap-2.5 rounded-full bg-[#FFFFFF] px-3 py-2">
                    {idx === 0 ? (
                      <Image
                        src="/images/avatar-builder-2.jpg"
                        alt="Verified builder profile"
                        width={28}
                        height={28}
                        className="h-7 w-7 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${item.iconBg}`}
                      >
                        <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </span>
                    )}
                    <span className="truncate text-xs font-semibold text-[#101828]">
                      {item.pill}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* SECTION 2: HOW IT WORKS */}
        <section
          id="how-it-works"
          className="border-t border-[#E4E4E7] py-16 lg:py-20"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C2410C]">
              How SkillGap works
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#101828] sm:text-4xl">
              Three steps from a job post to real, reviewable proof.
            </h2>
            <p className="mt-3 text-base text-[#52525B]">
              No bloated courses. No 40-hour playlists. Just the exact gaps
              standing between your current skills and the role you want.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col justify-between rounded-2xl border border-[#E4E4E7] bg-[#FFFFFF] p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-wider text-[#C2410C]">
                      STEP {item.step}
                    </span>
                    <span className="rounded-full bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-[#52525B]">
                      {item.meta}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#101828]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 3: LIVE WORKSPACE SHOWCASE */}
        <section
          id="workspace"
          className="border-t border-[#E4E4E7] py-16 lg:py-20"
        >
          <div className="rounded-3xl border border-[#E4E4E7] bg-[#FFFFFF] p-6 sm:p-10">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E7] pb-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                  Inside the studio
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#101828] sm:text-3xl">
                  Built like an engineering workspace, not a chatbot.
                </h2>
              </div>
              <Link
                href={primaryHref}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#101828] px-4 py-2 text-xs font-semibold text-[#FAF9F6] transition-colors hover:bg-[#1F2937]"
              >
                Try it with your own JD
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-12">
              {/* Left: Skill Diff Matrix */}
              <div className="space-y-4 lg:col-span-7">
                <div className="rounded-2xl border border-[#E4E4E7] bg-[#FAF9F6] p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
                      <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                      Already in your corner
                    </span>
                    <span className="text-xs font-semibold text-[#0F766E]">
                      4 matched
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "React & Next.js",
                      "TypeScript",
                      "SQL Fundamentals",
                      "REST APIs",
                    ].map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg border border-[#0F766E]/20 bg-[#F0FDFA] px-2.5 py-1 text-xs font-medium text-[#0F766E]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E4E4E7] bg-[#FAF9F6] p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-xs font-semibold text-[#C2410C]">
                      <Target className="h-4 w-4" strokeWidth={1.75} />
                      Gaps turned into your 7-day build
                    </span>
                    <span className="text-xs font-semibold text-[#C2410C]">
                      3 prioritized
                    </span>
                  </div>
                  <div className="space-y-2">
                    {[
                      {
                        name: "PostgreSQL RLS Policies",
                        level: "CRITICAL",
                        note: "Required for multi-tenant isolation in the JD",
                      },
                      {
                        name: "Structured LLM Validation (Zod)",
                        level: "CRITICAL",
                        note: "Needed for reliable production AI endpoints",
                      },
                      {
                        name: "Automated CI Pre-Flight Checks",
                        level: "IMPORTANT",
                        note: "Shows senior engineering discipline on GitHub",
                      },
                    ].map((gap) => (
                      <div
                        key={gap.name}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C2410C]/15 bg-[#FFFFFF] px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#101828]">
                            {gap.name}
                          </p>
                          <p className="text-[11px] text-[#52525B]">
                            {gap.note}
                          </p>
                        </div>
                        <span className="rounded-md bg-[#FFF7ED] px-2 py-0.5 text-[10px] font-bold text-[#C2410C]">
                          {gap.level}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: 7-Day Sprint Checklist Preview */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#E4E4E7] bg-[#101828] p-6 text-[#FAF9F6] lg:col-span-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FAF9F6]/60">
                      7-Day Sprint Board
                    </span>
                    <span className="rounded-full bg-[#C2410C] px-2.5 py-0.5 text-[11px] font-semibold text-[#FAF9F6]">
                      4 / 7 Done
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold">
                    Multi-Tenant Audit Log API
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#FAF9F6]/70">
                    Every checked day saves to PostgreSQL. Complete Day 7 to
                    automatically mark linked gaps as Proven.
                  </p>

                  <div className="mt-5 space-y-2.5">
                    {[
                      { day: "Day 01", task: "Schema + RLS tenant policies", done: true },
                      { day: "Day 02", task: "Auth middleware & JWT claims", done: true },
                      { day: "Day 03", task: "Strict Zod payload schemas", done: true },
                      { day: "Day 04", task: "Rate-limited ingestion route", done: true },
                      { day: "Day 05", task: "Integration tests & edge cases", done: false },
                    ].map((row) => (
                      <div
                        key={row.day}
                        className="flex items-center gap-3 rounded-xl bg-[#FFFFFF]/5 px-3 py-2 text-xs"
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${
                            row.done
                              ? "bg-[#0F766E] text-[#FAF9F6]"
                              : "border border-[#FAF9F6]/25"
                          }`}
                        >
                          {row.done && <Check className="h-3 w-3" strokeWidth={2.5} />}
                        </span>
                        <span className="font-semibold text-[#FAF9F6]/60">
                          {row.day}
                        </span>
                        <span
                          className={
                            row.done
                              ? "text-[#FAF9F6]/60 line-through"
                              : "text-[#FAF9F6]"
                          }
                        >
                          {row.task}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 border-t border-[#FAF9F6]/10 pt-4 text-xs text-[#FAF9F6]/70">
                  Includes 5 interview defense questions + docked mentor drawer.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: WHO IT'S FOR */}
        <section
          id="who-its-for"
          className="border-t border-[#E4E4E7] py-16 lg:py-20"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C2410C]">
              Who uses SkillGap
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#101828]">
              Made for people who would rather ship than talk.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {AUDIENCE_CARDS.map((card) => (
              <div
                key={card.role}
                className="rounded-2xl border border-[#E4E4E7] bg-[#FFFFFF] p-6"
              >
                <p className="text-xs font-semibold text-[#0F766E]">
                  {card.role}
                </p>
                <h3 className="mt-2 text-lg font-bold tracking-tight text-[#101828]">
                  {card.headline}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#52525B]">
                  {card.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 5: HONEST FAQ */}
        <section id="faq" className="border-t border-[#E4E4E7] py-16 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#C2410C]">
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

            <div className="divide-y divide-[#E4E4E7] rounded-2xl border border-[#E4E4E7] bg-[#FFFFFF] lg:col-span-8">
              {FAQS.map((item) => (
                <div key={item.q} className="p-6">
                  <h3 className="text-base font-semibold text-[#101828]">
                    {item.q}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                    {item.a}
                  </p>
                </div>
              ))}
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
    </div>
  );
}
