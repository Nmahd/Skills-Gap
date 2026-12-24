export interface DashboardMilestone {
  id: string;
  project_id: string;
  day_number: number;
  title: string;
  task_details: string;
  is_completed: boolean;
  completed_at: string | null;
}

export interface DashboardJd {
  id: string;
  company_name: string;
  job_title: string;
  match_score: number;
  initial_match_score: number;
  analyzed_at: string | null;
  created_at: string;
  matched_count: number;
  total_gaps: number;
  open_gaps: number;
  proven_gaps: number;
  critical_gaps: number;
  important_gaps: number;
  nice_gaps: number;
  project_id: string | null;
  project_title: string | null;
  project_tagline: string | null;
  project_github_url: string | null;
  project_live_url: string | null;
  completed_days: number;
  total_days: number;
  milestones: DashboardMilestone[];
}
