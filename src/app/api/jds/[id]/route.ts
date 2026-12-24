import { NextResponse, type NextRequest } from "next/server";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = await createClient();

  const [jdRes, gapsRes, projectRes, skillsCountRes, chatRes] =
    await Promise.all([
      supabase
        .from("job_descriptions")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("skill_gaps")
        .select("*")
        .eq("jd_id", id)
        .eq("user_id", user.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("portfolio_projects")
        .select("*")
        .eq("jd_id", id)
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("user_skills")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("chat_messages")
        .select("*")
        .eq("jd_id", id)
        .eq("user_id", user.id)
        .order("created_at", { ascending: true }),
    ]);

  if (jdRes.error || !jdRes.data) {
    return NextResponse.json(
      { error: "Job description not found" },
      { status: 404 }
    );
  }

  let milestones: unknown[] = [];
  if (projectRes.data) {
    const msRes = await supabase
      .from("project_milestones")
      .select("*")
      .eq("project_id", projectRes.data.id)
      .eq("user_id", user.id)
      .order("day_number", { ascending: true });
    milestones = msRes.data ?? [];
  }

  return NextResponse.json({
    jd: jdRes.data,
    gaps: gapsRes.data ?? [],
    project: projectRes.data ?? null,
    milestones,
    userSkillsCount: skillsCountRes.count ?? 0,
    messages: chatRes.data ?? [],
  });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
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
