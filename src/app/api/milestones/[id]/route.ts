import { NextResponse, type NextRequest } from "next/server";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { toggleMilestoneSchema } from "@/lib/validators";
import { clampScore } from "@/lib/utils";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = toggleMilestoneSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "is_completed boolean is required" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: milestone, error: updateErr } = await supabase
    .from("project_milestones")
    .update({
      is_completed: parsed.data.is_completed,
      completed_at: parsed.data.is_completed ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (updateErr || !milestone) {
    return NextResponse.json(
      { error: updateErr?.message ?? "Milestone not found" },
      { status: 404 }
    );
  }

  // Bidirectional Smart Logic: check all milestones for this project
  const [allMsRes, projectRes] = await Promise.all([
    supabase
      .from("project_milestones")
      .select("id, is_completed")
      .eq("project_id", milestone.project_id)
      .eq("user_id", user.id),
    supabase
      .from("portfolio_projects")
      .select("id, jd_id")
      .eq("id", milestone.project_id)
      .eq("user_id", user.id)
      .single(),
  ]);

  const allMilestones = allMsRes.data ?? [];
  const totalDays = allMilestones.length || 7;
  const completedCount = allMilestones.filter((m) => m.is_completed).length;
  const allCompleted = totalDays > 0 && completedCount === totalDays;

  let updatedGaps = null;
  let updatedMatchScore: number | null = null;

  if (projectRes.data?.jd_id) {
    const jdId = projectRes.data.jd_id;
    const nextStatus = allCompleted
      ? "proven"
      : completedCount > 0
      ? "in_progress"
      : "missing";

    await supabase
      .from("skill_gaps")
      .update({ status: nextStatus })
      .eq("jd_id", jdId)
      .eq("user_id", user.id);

    const { data: jdRow } = await supabase
      .from("job_descriptions")
      .select("initial_match_score")
      .eq("id", jdId)
      .eq("user_id", user.id)
      .single();

    if (jdRow) {
      const baseScore = jdRow.initial_match_score ?? 0;
      const ratio = completedCount / totalDays;
      updatedMatchScore = clampScore(baseScore + (100 - baseScore) * ratio);

      await supabase
        .from("job_descriptions")
        .update({ match_score: updatedMatchScore })
        .eq("id", jdId)
        .eq("user_id", user.id);
    }

    const { data: gaps } = await supabase
      .from("skill_gaps")
      .select("*")
      .eq("jd_id", jdId)
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    updatedGaps = gaps ?? [];
  }

  return NextResponse.json({
    milestone,
    completedCount,
    totalDays,
    allCompleted,
    updatedMatchScore,
    gaps: updatedGaps,
  });
}
