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
- `GEMINI_API_KEY`, `GEMINI_MODEL` (e.g. `gemini-helium` or `gemini-3.5-flash-lite`)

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
- **2026-12-24:** Migrated AI backend from OpenRouter to official Google GenAI SDK (`@google/genai` 3.12.0, `interactions.create`) in `src/lib/gemini.ts` with native JSON Schema constrained decoding, scanned/Canva PDF inline document fallback, and strict `GEMINI_API_KEY` + `GEMINI_MODEL` env validation.
- **2026-12-24:** Upgraded to holistic Career Profile (`003_profile_education_experience.sql` adding `education`, `experience`, `resume_summary`), strict 3-step wizards on `/onboarding` & `/dashboard`, UX-friendly **My Profile & Skills** with safe 2-click **Clear All**, anti-abuse multilingual/scope-locked chatbots, and 2–4s throughput-sorted OpenRouter client.
- **2026-12-24:** Added `/onboarding` flow (`user_profiles` table + RLS), Resume/LinkedIn auto-skill extraction (`/api/skills/extract`, `/api/skills/bulk`, `unpdf` + `mammoth`), switched OpenRouter to `openrouter/free`, and unified typography to single `Geist` font.
- **2026-12-24:** Initial greenfield build completed — Next.js 16 scaffold, live Supabase migration applied with 6 RLS tables, Email + Google OAuth, 6 protected API routes, and full Editorial Career Studio UI.
