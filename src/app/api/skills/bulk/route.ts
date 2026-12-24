import { NextResponse, type NextRequest } from "next/server";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { bulkSkillsSaveSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = bulkSkillsSaveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid skills list" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("user_skills")
    .select("skill_name")
    .eq("user_id", user.id);

  const existingSet = new Set(
    (existing ?? []).map((row) => row.skill_name.trim().toLowerCase())
  );

  const toInsert = [];
  for (const item of parsed.data.skills) {
    const key = item.skill_name.trim().toLowerCase();
    if (!key || existingSet.has(key)) continue;
    existingSet.add(key);
    toInsert.push({
      user_id: user.id,
      skill_name: item.skill_name.trim(),
      category: item.category,
      proficiency: item.proficiency,
    });
  }

  if (toInsert.length === 0) {
    return NextResponse.json({
      inserted: [],
      skippedCount: parsed.data.skills.length,
    });
  }

  const { data: inserted, error } = await supabase
    .from("user_skills")
    .insert(toInsert)
    .select("*");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      inserted: inserted ?? [],
      skippedCount: parsed.data.skills.length - toInsert.length,
    },
    { status: 201 }
  );
}
