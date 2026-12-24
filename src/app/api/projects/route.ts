import { NextResponse, type NextRequest } from "next/server";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { updateProjectLinksSchema } from "@/lib/validators";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const [projectsRes, jdsRes, milestonesRes, gapsRes] = await Promise.all([
    supabase
      .from("portfolio_projects")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("job_descriptions")
      .select("id, company_name, job_title, match_score")
      .eq("user_id", user.id),
    supabase
      .from("project_milestones")
      .select("id, project_id, day_number, is_completed")
      .eq("user_id", user.id),
    supabase
      .from("skill_gaps")
      .select("id, jd_id, skill_name, status")
      .eq("user_id", user.id),
  ]);

  if (projectsRes.error) {
    return NextResponse.json(
      { error: projectsRes.error.message },
      { status: 500 }
    );
  }

  const jdMap = new Map((jdsRes.data ?? []).map((j) => [j.id, j]));
  const milestones = milestonesRes.data ?? [];
  const gaps = gapsRes.data ?? [];

  const enriched = (projectsRes.data ?? []).map((project) => {
    const jd = jdMap.get(project.jd_id);
    const projMilestones = milestones.filter((m) => m.project_id === project.id);
    const completedDays = projMilestones.filter((m) => m.is_completed).length;
    const jdGaps = gaps.filter((g) => g.jd_id === project.jd_id);

    return {
      ...project,
      company_name: jd?.company_name ?? "Target Role",
      job_title: jd?.job_title ?? "Role",
      match_score: jd?.match_score ?? 0,
      completed_days: completedDays,
      total_days: projMilestones.length || 7,
      proven_skills: jdGaps
        .filter((g) => g.status === "proven")
        .map((g) => g.skill_name),
      targeted_skills: jdGaps.map((g) => g.skill_name),
    };
  });

  return NextResponse.json({ projects: enriched });
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateProjectLinksSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid URL payload" },
      { status: 400 }
    );
  }

  const updates: Record<string, string | null> = {};
  if (parsed.data.github_url !== undefined) {
    updates.github_url =
      parsed.data.github_url && parsed.data.github_url.trim() !== ""
        ? parsed.data.github_url.trim()
        : null;
  }
  if (parsed.data.live_url !== undefined) {
    updates.live_url =
      parsed.data.live_url && parsed.data.live_url.trim() !== ""
        ? parsed.data.live_url.trim()
        : null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("portfolio_projects")
    .update(updates)
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ project: data });
}
