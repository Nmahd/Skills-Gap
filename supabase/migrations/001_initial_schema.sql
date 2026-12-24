-- SkillGap Reverse-Mapper: Hardened PostgreSQL Schema + Strict RLS
-- Idempotent migration safe for re-runs

create extension if not exists pgcrypto;

-- 1. User's Current Skills
create table if not exists public.user_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  skill_name text not null,
  category text not null default 'General',
  proficiency int not null default 3 check (proficiency between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_user_skills_unique_name
  on public.user_skills (user_id, lower(trim(skill_name)));
create index if not exists idx_user_skills_user_id
  on public.user_skills (user_id);

-- 2. Saved Target Job Descriptions
create table if not exists public.job_descriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  company_name text not null,
  job_title text not null,
  raw_jd text not null,
  match_score int not null default 0 check (match_score between 0 and 100),
  initial_match_score int not null default 0 check (initial_match_score between 0 and 100),
  matched_skills jsonb not null default '[]'::jsonb,
  analysis_summary text,
  analyzed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_job_descriptions_user_id
  on public.job_descriptions (user_id, created_at desc);

-- 3. Extracted Skill Gaps (Linked to JD)
create table if not exists public.skill_gaps (
  id uuid primary key default gen_random_uuid(),
  jd_id uuid references public.job_descriptions(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  skill_name text not null,
  reason text,
  priority text not null default 'important' check (priority in ('critical', 'important', 'nice_to_have')),
  status text not null default 'missing' check (status in ('missing', 'in_progress', 'proven')),
  created_at timestamptz not null default now()
);

create unique index if not exists idx_skill_gaps_unique_per_jd
  on public.skill_gaps (jd_id, lower(trim(skill_name)));
create index if not exists idx_skill_gaps_jd_id
  on public.skill_gaps (jd_id);
create index if not exists idx_skill_gaps_user_id
  on public.skill_gaps (user_id);

-- 4. Generated 1-Week Portfolio Projects
create table if not exists public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  jd_id uuid references public.job_descriptions(id) on delete cascade not null unique,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  tagline text not null,
  architecture_summary text not null,
  tech_stack jsonb not null default '[]'::jsonb,
  core_features jsonb not null default '[]'::jsonb,
  interview_qa jsonb not null default '[]'::jsonb,
  github_url text,
  live_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_portfolio_projects_user_id
  on public.portfolio_projects (user_id, created_at desc);

-- 5. Daily Milestones (Day 1 to Day 7)
create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.portfolio_projects(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  day_number int not null check (day_number between 1 and 7),
  title text not null,
  task_details text not null,
  is_completed boolean not null default false,
  completed_at timestamptz,
  unique (project_id, day_number)
);

create index if not exists idx_project_milestones_project_id
  on public.project_milestones (project_id);
create index if not exists idx_project_milestones_user_id
  on public.project_milestones (user_id);

-- 6. Persistent Context-Aware Chat History
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  jd_id uuid references public.job_descriptions(id) on delete cascade not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_jd_created
  on public.chat_messages (jd_id, created_at asc);
create index if not exists idx_chat_messages_user_id
  on public.chat_messages (user_id);

-- Automatic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_skills_updated_at on public.user_skills;
create trigger trg_user_skills_updated_at
  before update on public.user_skills
  for each row execute function public.set_updated_at();

drop trigger if exists trg_job_descriptions_updated_at on public.job_descriptions;
create trigger trg_job_descriptions_updated_at
  before update on public.job_descriptions
  for each row execute function public.set_updated_at();

drop trigger if exists trg_portfolio_projects_updated_at on public.portfolio_projects;
create trigger trg_portfolio_projects_updated_at
  before update on public.portfolio_projects
  for each row execute function public.set_updated_at();

-- Enable Row Level Security (RLS) on all 6 tables
alter table public.user_skills enable row level security;
alter table public.job_descriptions enable row level security;
alter table public.skill_gaps enable row level security;
alter table public.portfolio_projects enable row level security;
alter table public.project_milestones enable row level security;
alter table public.chat_messages enable row level security;

-- RLS Policies (using (select auth.uid()) for optimal query planning)
drop policy if exists "user_skills_owner_all" on public.user_skills;
create policy "user_skills_owner_all" on public.user_skills
  for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "job_descriptions_owner_all" on public.job_descriptions;
create policy "job_descriptions_owner_all" on public.job_descriptions
  for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "skill_gaps_owner_all" on public.skill_gaps;
create policy "skill_gaps_owner_all" on public.skill_gaps
  for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "portfolio_projects_owner_all" on public.portfolio_projects;
create policy "portfolio_projects_owner_all" on public.portfolio_projects
  for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "project_milestones_owner_all" on public.project_milestones;
create policy "project_milestones_owner_all" on public.project_milestones
  for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "chat_messages_owner_all" on public.chat_messages;
create policy "chat_messages_owner_all" on public.chat_messages
  for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
