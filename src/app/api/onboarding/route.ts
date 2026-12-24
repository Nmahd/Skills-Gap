import { NextResponse, type NextRequest } from "next/server";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { onboardingProfileSchema } from "@/lib/validators";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const [profileRes, skillsCountRes] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("user_skills")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
  ]);

  if (profileRes.error) {
    return NextResponse.json(
      { error: profileRes.error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    profile: profileRes.data ?? null,
    skillsCount: skillsCountRes.count ?? 0,
  });
}

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = onboardingProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid onboarding payload" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const linkedinUrl =
    parsed.data.linkedin_url && parsed.data.linkedin_url.trim() !== ""
      ? parsed.data.linkedin_url.trim()
      : null;

  const { data: profile, error: profileErr } = await supabase
    .from("user_profiles")
    .upsert(
      {
        user_id: user.id,
        full_name: parsed.data.full_name,
        current_title: parsed.data.current_title,
        target_role: parsed.data.target_role,
        experience_level: parsed.data.experience_level,
        linkedin_url: linkedinUrl,
        resume_summary: parsed.data.resume_summary?.trim() || null,
        education: parsed.data.education ?? [],
        experience: parsed.data.experience ?? [],
        onboarding_completed: true,
      },
      { onConflict: "user_id" }
    )
    .select("*")
    .single();

  if (profileErr) {
    return NextResponse.json({ error: profileErr.message }, { status: 500 });
  }

  let savedSkillsCount = 0;
  if (parsed.data.skills && parsed.data.skills.length > 0) {
    const { data: existing } = await supabase
      .from("user_skills")
      .select("skill_name")
      .eq("user_id", user.id);

    const existingSet = new Set(
      (existing ?? []).map((r) => r.skill_name.trim().toLowerCase())
    );

    const toInsert = [];
    for (const s of parsed.data.skills) {
      const key = s.skill_name.trim().toLowerCase();
      if (!key || existingSet.has(key)) continue;
      existingSet.add(key);
      toInsert.push({
        user_id: user.id,
        skill_name: s.skill_name.trim(),
        category: s.category,
        proficiency: s.proficiency,
      });
    }

    if (toInsert.length > 0) {
      const { error: insertErr } = await supabase
        .from("user_skills")
        .insert(toInsert);
      if (insertErr) {
        return NextResponse.json({ error: insertErr.message }, { status: 500 });
      }
      savedSkillsCount = toInsert.length;
    }
  }

  return NextResponse.json({
    profile,
    savedSkillsCount,
  });
}
