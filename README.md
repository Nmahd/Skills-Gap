# SkillGap — Editorial Career Studio

**Stop polishing resumes. Build proof.**

SkillGap Reverse-Mapper is a full-stack career studio built with **Next.js 16 (App Router, TypeScript)**, **React 19**, **Tailwind CSS v4**, **Supabase PostgreSQL (RLS + SSR Auth)**, and **OpenRouter AI**.

Paste any target job description (or auto-fetch it from a public job link), diff it against your real skill inventory (auto-extracted from your Resume PDF, LinkedIn PDF, or public GitHub profile), and ship a focused 7-day proof-of-work portfolio project with 5 interview defense Q&As and a context-aware engineering mentor.

---

## Key Features

- **Editorial Career Studio Design:** Warm alabaster (`#FAF9F6`), crisp hairline cards (`#FFFFFF` / `1px solid #E4E4E7`), Deep Navy (`#101828`), Burnt Terracotta (`#C2410C`), and Deep Teal (`#0F766E`) — unified `Geist` typography, zero neon/purple AI-wrapper clutter.
- **Guided Onboarding (`/onboarding`):** First-time users complete a career baseline profile (`user_profiles`) and auto-import skills before entering the studio.
- **Auto-Skill Extraction (`/api/skills/extract` & `/api/skills/bulk`):**
  - Upload a **Resume or LinkedIn PDF** (`unpdf`), **DOCX** (`mammoth`), or **TXT** (magic-byte validated, max 5 MB).
  - Paste a public **GitHub profile URL** (`https://github.com/<username>`) or **portfolio link**, or paste profile text directly.
- **Job Post URL Auto-Fill (`/api/jds/extract-url`):** Paste a public job posting URL (Greenhouse, Lever, Ashby, Workable, company careers, public LinkedIn job posts) to auto-fill Company Name, Job Title, and Raw JD via Schema.org `JobPosting` JSON-LD + AI fallback.
- **Skill Diff Matrix (`/jds/[id]`):** Side-by-side Matched/Proven skills vs. prioritized Missing Gaps (`critical`, `important`, `nice_to_have`).
- **7-Day Proof Blueprint & Bidirectional Auto-Proven Sprint:** Generate a custom 1-week project with 7 daily checkboxes. Completing 7/7 days automatically flips linked skill gaps to `proven` and updates your role match score.
- **Interview Defense & Persistent Context-Aware Mentor:** 5 tailored technical/recruiter Q&As plus a collapsible right-side OpenRouter Mentor Drawer that reads your live JD, gaps, and sprint progress (persisted in PostgreSQL).
- **Proof Portfolio Tracker (`/projects`):** Save validated `https://` GitHub repo and Live Demo URLs for every generated project.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16.5 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, `Geist` |
| Auth & Middleware | Supabase Auth (Email/Password + Google OAuth), `@supabase/ssr`, Next.js 16 `src/proxy.ts` (`getClaims()` JWKS verification) |
| Database | Supabase PostgreSQL across 7 relational tables with strict Row-Level Security (`(select auth.uid()) = user_id`) |
| AI & Document Parsing | Server-only OpenRouter client (`json_schema` + Zod validation + prompt-injection boundaries), `unpdf`, `mammoth` |
| Hosting | Vercel (Next.js) + Supabase Cloud |

---

## Database Schema (7 Tables — All RLS Enabled)

Migrations live in [`supabase/migrations/`](./supabase/migrations/):

1. `user_profiles` — Onboarding state, name, current title, target role, experience level, LinkedIn URL.
2. `user_skills` — User's baseline skill inventory with category & proficiency (`1–5`) and case-insensitive unique index.
3. `job_descriptions` — Target JDs with `match_score`, `initial_match_score`, `matched_skills` (`jsonb`), and `analysis_summary`.
4. `skill_gaps` — Prioritized gaps (`critical`, `important`, `nice_to_have`) and live status (`missing`, `in_progress`, `proven`).
5. `portfolio_projects` — Generated 1-week proof projects with architecture, stack, features, `interview_qa`, `github_url`, and `live_url`.
6. `project_milestones` — Day 1–7 checklist items with direct `user_id` for fast RLS.
7. `chat_messages` — Persistent context-aware mentor history per JD.

---

## Environment Variables

Copy [`.env.example`](./.env.example) to `.env.local` for local development, and configure the same variables in **Vercel → Project Settings → Environment Variables**:

| Variable | Scope | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Your Supabase Project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Client & Server | Your Supabase Publishable key (`sb_publishable_...`) |
| `NEXT_PUBLIC_APP_URL` | Client & Server | Your live app URL (`http://localhost:3000` locally, `https://your-app.vercel.app` on Vercel) |
| `OPENROUTER_API_KEY` | Server Only | Your OpenRouter API key (`sk-or-v1-...`) — never exposed to browser |
| `OPENROUTER_BASE_URL` | Server Only | `https://openrouter.ai/api/v1` |
| `OPENROUTER_MODEL` | Server Only | Active OpenRouter model ID (e.g. `openrouter/free` or any structured-output model) |
| `OPENROUTER_APP_TITLE` | Server Only | `SkillGap Reverse-Mapper` |
| `DATABASE_URL` | Local Migrations Only | Direct Postgres URI (only required when running `npm run db:migrate`) |

> Zero secrets, keys, or model defaults are hardcoded anywhere in `src/`. Missing environment variables fail fast via `src/lib/env.ts`.

---

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure .env.local from .env.example

# 3. Apply PostgreSQL migrations & RLS policies
npm run db:migrate

# 4. Run development server
npm run dev
```

### Google OAuth Setup (Supabase)
1. Create a Web OAuth Client in Google Cloud Console with Authorized Redirect URI: `https://<your-supabase-ref>.supabase.co/auth/v1/callback`.
2. Paste the Client ID & Secret in **Supabase Dashboard → Authentication → Providers → Google** and save.
3. Add `http://localhost:3000/auth/callback` and `https://<your-vercel-domain>/auth/callback` in **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.
