# ARCHITECTURE_STATE — SkillGap Reverse-Mapper

## Active Stack (Pinned Latest Stable)
- **Framework:** Next.js 16.5.3 (App Router, `src/proxy.ts`), React 19.3.1, TypeScript 6.x
- **Styling:** Tailwind CSS 4.3.5 (`@tailwindcss/postcss`), single unified `Geist` font (`next/font/google`), `lucide-react`
- **Document Parsing:** `unpdf` 3.1.0 (PDF) + `mammoth` 1.13.1 (DOCX) with magic-byte validation (`%PDF-`, `PK`)
- **Database & Auth:** Supabase PostgreSQL + `@supabase/supabase-js` 2.121.0 + `@supabase/ssr` 0.12.7 (`getClaims()` JWKS verification, Email/Password + Google OAuth)
- **Validation & AI:** `zod` 4.6.7 + Official Google GenAI SDK (`@google/genai` 3.12.0, `interactions.create`) in server-only `src/lib/gemini.ts` with native `response_format` JSON schema enforcement, Zod validation, scanned-PDF inline document fallback, and XML untrusted-data boundaries

## Environment Contract (Zero Hardcoded Fallbacks)
Validated strictly in `src/lib/env.ts`:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_APP_URL`
- `DATABASE_URL` (migrations only)
- `GEMINI_API_KEY`, `GEMINI_MODEL` (e.g. `gemini-3.5-flash-lite` or `gemini-3.6-flash`), optional `GEMINI_FALLBACK_MODEL`
- Optional zero-card OpenAI-compatible failover providers (auto-cascaded on Gemini `429`/`503`/`504`): `CEREBRAS_API_KEY` (+ `CEREBRAS_MODEL`), `GROQ_API_KEY` (+ `GROQ_MODEL`), `OPENROUTER_API_KEY` (+ `OPENROUTER_MODEL`), `NVIDIA_API_KEY` (+ `NVIDIA_MODEL`)

## Database Schema (`supabase/migrations/001..003`)
7 RLS-enabled tables (`(select auth.uid()) = user_id`):
0. `user_profiles` (`full_name`, `current_title`, `target_role`, `experience_level`, `linkedin_url`, `resume_summary`, `education jsonb`, `experience jsonb`, `onboarding_completed`)
1. `user_skills` (unique `(user_id, lower(trim(skill_name)))`)
2. `job_descriptions` (`match_score`, `initial_match_score`, `matched_skills jsonb`, `analysis_summary`)
3. `skill_gaps` (unique `(jd_id, lower(trim(skill_name)))`, priority, status)
4. `portfolio_projects` (unique `jd_id`, `tech_stack`, `core_features`, `interview_qa`, validated `github_url` & `live_url`)
5. `project_milestones` (direct `user_id`, unique `(project_id, day_number)`, bidirectional 7/7 auto-proven trigger in `/api/milestones/[id]`)
6. `chat_messages` (persistent context-aware history per `jd_id`)

## Latest Updates
- **2026-12-24:** Revamped Home page (`src/app/page.tsx`) with reference-inspired editorial SaaS sections (`src/components/landing-sections.tsx`), anti-AI-slop humanized copy, newly generated studio visuals (`public/images/insights-engineer.jpg`, `public/images/showcase-sprint.jpg`), and an interactive Hero Live Dashboard Snapshot (`src/components/hero-dashboard-snapshot.tsx`) with fake demo identity (`alex.chen@devmail.io`) and SVG readiness/growth graphs while keeping the original Hero layout untouched.
- **2026-12-24:** Revamped workspace UX inspired by Linear/Stripe/Teal — upgraded `AppShell` with step-by-step 5-tab sidebar (`Overview`, `1. Skills`, `2. Target Roles`, `3. Active Sprint`, `4. Proof Portfolio`) + live server-computed badges & Readiness Mini-Meter; added dedicated `/roles` & `/sprints` routes; redesigned `/dashboard` with a single-focus "Next Best Action" hero and 2 zero-dependency interactive SVG graphs (`Readiness Score` radial gauge + stacked coverage bar, and `7-Day Match Growth Curve` / `By Role` bar chart).
- **2026-12-24:** Hardened Gemini SDK resilience in `src/lib/gemini.ts` (native SDK `timeout` + `AbortSignal` cancellation, smart 2-attempt retry with optional `GEMINI_FALLBACK_MODEL` and `thinking_level: "minimal"`, typed `GeminiApiError` HTTP status mapping), aligned client/server timeout budgets across all dashboard & onboarding AI flows, and added multi-layer homepage `/api/public-chat` anti-abuse guard (`src/lib/public-chat-guard.ts`: IP + Wi-Fi `/24` subnet + geo-location + device fingerprint + HMAC-signed HttpOnly quota cookie).
- **2026-12-24:** Migrated AI backend from OpenRouter to official Google GenAI SDK (`@google/genai` 3.12.0, `interactions.create`) in `src/lib/gemini.ts` with native JSON Schema constrained decoding, scanned/Canva PDF inline document fallback, and strict `GEMINI_API_KEY` + `GEMINI_MODEL` env validation.
- **2026-12-24:** Upgraded to holistic Career Profile (`003_profile_education_experience.sql` adding `education`, `experience`, `resume_summary`), strict 3-step wizards on `/onboarding` & `/dashboard`, UX-friendly **My Profile & Skills** with safe 2-click **Clear All**, anti-abuse multilingual/scope-locked chatbots, and 2–4s throughput-sorted OpenRouter client.
