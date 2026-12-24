import { NextResponse, type NextRequest } from "next/server";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { createJdSchema } from "@/lib/validators";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const [jdsRes, gapsRes, projectsRes, milestonesRes] = await Promise.all([
    supabase
      .from("job_descriptions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("skill_gaps")
      .select("id, jd_id, skill_name, status, priority")
      .eq("user_id", user.id),
    supabase
      .from("portfolio_projects")
      .select("id, jd_id, title, tagline, github_url, live_url")
      .eq("user_id", user.id),
    supabase
      .from("project_milestones")
      .select("id, project_id, day_number, title, task_details, is_completed, completed_at")
      .eq("user_id", user.id)
      .order("day_number", { ascending: true }),
  ]);

  if (jdsRes.error) {
    return NextResponse.json({ error: jdsRes.error.message }, { status: 500 });
  }

  const gaps = gapsRes.data ?? [];
  const projects = projectsRes.data ?? [];
  const milestones = milestonesRes.data ?? [];

  const enriched = (jdsRes.data ?? []).map((jd) => {
    const jdGaps = gaps.filter((g) => g.jd_id === jd.id);
    const project = projects.find((p) => p.jd_id === jd.id) ?? null;
    const projectMilestones = project
      ? milestones
          .filter((m) => m.project_id === project.id)
          .sort((a, b) => a.day_number - b.day_number)
      : [];
    const completedDays = projectMilestones.filter((m) => m.is_completed).length;
    const matchedSkillsArray = Array.isArray(jd.matched_skills)
      ? jd.matched_skills
      : [];

    return {
      ...jd,
      matched_count: matchedSkillsArray.length,
      total_gaps: jdGaps.length,
      open_gaps: jdGaps.filter((g) => g.status !== "proven").length,
      proven_gaps: jdGaps.filter((g) => g.status === "proven").length,
      critical_gaps: jdGaps.filter(
        (g) => g.priority === "critical" && g.status !== "proven"
      ).length,
      important_gaps: jdGaps.filter(
        (g) => g.priority === "important" && g.status !== "proven"
      ).length,
      nice_gaps: jdGaps.filter(
        (g) => g.priority === "nice_to_have" && g.status !== "proven"
      ).length,
      project_id: project?.id ?? null,
      project_title: project?.title ?? null,
      project_tagline: project?.tagline ?? null,
      project_github_url: project?.github_url ?? null,
      project_live_url: project?.live_url ?? null,
      completed_days: completedDays,
      total_days: projectMilestones.length,
      milestones: projectMilestones,
    };
  });

  return NextResponse.json({ jds: enriched });
}

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createJdSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid JD payload" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("job_descriptions")
    .insert({
      user_id: user.id,
      company_name: parsed.data.company_name,
      job_title: parsed.data.job_title,
      raw_jd: parsed.data.raw_jd,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ jd: data }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing JD id" }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("job_descriptions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
