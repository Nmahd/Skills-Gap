-- 003: Add holistic resume context (Education, Experience, Summary) to user_profiles
alter table public.user_profiles
  add column if not exists resume_summary text,
  add column if not exists education jsonb not null default '[]'::jsonb,
  add column if not exists experience jsonb not null default '[]'::jsonb;
