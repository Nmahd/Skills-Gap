import { redirect } from "next/navigation";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { AppShell, type SidebarStats } from "@/components/app-shell";

export default async function WorkspaceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/auth");
  }

  const supabase = await createClient();
  const [profileRes, skillsRes, jdsRes, projectsRes, milestonesRes] =
    await Promise.all([
      supabase
        .from("user_profiles")
        .select("onboarding_completed, target_role")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("user_skills")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("job_descriptions")
        .select("id, match_score, analyzed_at")
        .eq("user_id", user.id),
      supabase
        .from("portfolio_projects")
        .select("id, github_url, live_url")
        .eq("user_id", user.id),
      supabase
        .from("project_milestones")
        .select("id, is_completed")
        .eq("user_id", user.id),
    ]);

  if (!profileRes.data?.onboarding_completed) {
    redirect("/onboarding");
  }

  const jds = jdsRes.data ?? [];
  const analyzedJds = jds.filter((j) => j.analyzed_at !== null);
  const avgMatch =
    analyzedJds.length > 0
      ? Math.round(
          analyzedJds.reduce((sum, j) => sum + (j.match_score ?? 0), 0) /
            analyzedJds.length
        )
      : 0;

  const milestones = milestonesRes.data ?? [];
  const completedDays = milestones.filter((m) => m.is_completed).length;
  const projects = projectsRes.data ?? [];
  const shippedProjects = projects.filter(
    (p) => Boolean(p.github_url) || Boolean(p.live_url)
  ).length;

  const stats: SidebarStats = {
    skillsCount: skillsRes.count ?? 0,
    rolesCount: jds.length,
    completedDays,
    totalDays: milestones.length,
    projectsCount: projects.length,
    shippedProjects,
    avgMatch,
  };

  return (
    <AppShell userEmail={user.email ?? null} stats={stats}>
      {children}
    </AppShell>
  );
}
