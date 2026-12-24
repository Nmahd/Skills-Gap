export type SkillCategory =
  | "Frontend"
  | "Backend"
  | "Data"
  | "DevOps"
  | "Design"
  | "Tools"
  | "General";

export const SKILL_CATEGORIES: readonly SkillCategory[] = [
  "Frontend",
  "Backend",
  "Data",
  "DevOps",
  "Design",
  "Tools",
  "General",
] as const;

export type GapPriority = "critical" | "important" | "nice_to_have";
export type GapStatus = "missing" | "in_progress" | "proven";

export type ExperienceLevel = "student" | "junior" | "mid" | "senior" | "lead";

export interface EducationItem {
  degree: string;
  institution: string;
  year: string;
}

export interface ExperienceItem {
  role: string;
  company: string;
  duration: string;
  highlight: string;
}

export interface UserProfile {
  user_id: string;
  full_name: string;
  current_title: string;
  target_role: string;
  experience_level: ExperienceLevel;
  linkedin_url: string | null;
  resume_summary: string | null;
  education: EducationItem[];
  experience: ExperienceItem[];
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserSkill {
  id: string;
  user_id: string;
  skill_name: string;
  category: SkillCategory;
  proficiency: number;
  created_at: string;
  updated_at: string;
}

export interface MatchedSkillItem {
  skill_name: string;
  evidence: string;
}

export interface JobDescription {
  id: string;
  user_id: string;
  company_name: string;
  job_title: string;
  raw_jd: string;
  match_score: number;
  initial_match_score: number;
  matched_skills: MatchedSkillItem[];
  analysis_summary: string | null;
  analyzed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SkillGap {
  id: string;
  jd_id: string;
  user_id: string;
  skill_name: string;
  reason: string | null;
  priority: GapPriority;
  status: GapStatus;
  created_at: string;
}

export interface InterviewQA {
  question: string;
  focus_area: string;
  talking_points: string[];
}

export interface PortfolioProject {
  id: string;
  jd_id: string;
  user_id: string;
  title: string;
  tagline: string;
  architecture_summary: string;
  tech_stack: string[];
  core_features: string[];
  interview_qa: InterviewQA[];
  github_url: string | null;
  live_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectMilestone {
  id: string;
  project_id: string;
  user_id: string;
  day_number: number;
  title: string;
  task_details: string;
  is_completed: boolean;
  completed_at: string | null;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  jd_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}
