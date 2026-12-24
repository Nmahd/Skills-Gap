import { z } from "zod";
import { SKILL_CATEGORIES } from "@/types/database";

export const skillCategorySchema = z.enum(SKILL_CATEGORIES);

export const createSkillSchema = z.object({
  skill_name: z
    .string()
    .trim()
    .min(1, "Skill name is required")
    .max(80, "Skill name must be 80 characters or fewer"),
  category: skillCategorySchema.default("General"),
  proficiency: z.number().int().min(1).max(5).default(3),
});

export const updateSkillSchema = z.object({
  id: z.string().uuid("Invalid skill ID"),
  skill_name: z.string().trim().min(1).max(80).optional(),
  category: skillCategorySchema.optional(),
  proficiency: z.number().int().min(1).max(5).optional(),
});

export const createJdSchema = z.object({
  company_name: z
    .string()
    .trim()
    .min(1, "Company name is required")
    .max(120, "Company name is too long"),
  job_title: z
    .string()
    .trim()
    .min(2, "Job title is required")
    .max(140, "Job title is too long"),
  raw_jd: z
    .string()
    .trim()
    .min(40, "Paste at least 40 characters of the job description")
    .max(15000, "Job description must be 15,000 characters or fewer"),
});

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(500, "URL is too long")
  .refine((val) => {
    if (val === "") return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "URL must start with https:// or http://");

export const updateProjectLinksSchema = z.object({
  id: z.string().uuid("Invalid project ID"),
  github_url: safeHttpUrlSchema.nullable().optional(),
  live_url: safeHttpUrlSchema.nullable().optional(),
});

export const toggleMilestoneSchema = z.object({
  is_completed: z.boolean(),
});

export const chatRequestSchema = z.object({
  jd_id: z.string().uuid("Invalid JD ID"),
  message: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(2000, "Message must be 2,000 characters or fewer"),
});

export const generateProjectRequestSchema = z.object({
  jd_id: z.string().uuid("Invalid JD ID"),
});

export const experienceLevelSchema = z.enum([
  "student",
  "junior",
  "mid",
  "senior",
  "lead",
]);

function normalizeCategory(raw: unknown): (typeof SKILL_CATEGORIES)[number] {
  if (typeof raw !== "string") return "General";
  const lower = raw.trim().toLowerCase();
  const exact = SKILL_CATEGORIES.find((c) => c.toLowerCase() === lower);
  if (exact) return exact;
  if (lower.includes("front") || lower.includes("ui") || lower.includes("web"))
    return "Frontend";
  if (lower.includes("back") || lower.includes("api") || lower.includes("server"))
    return "Backend";
  if (lower.includes("data") || lower.includes("sql") || lower.includes("ml") || lower.includes("ai"))
    return "Data";
  if (lower.includes("devops") || lower.includes("cloud") || lower.includes("infra"))
    return "DevOps";
  if (lower.includes("design") || lower.includes("ux")) return "Design";
  if (lower.includes("tool") || lower.includes("git") || lower.includes("office"))
    return "Tools";
  return "General";
}

export const extractedSkillItemSchema = z.object({
  skill_name: z.string().trim().min(1).max(80),
  category: z.preprocess(normalizeCategory, skillCategorySchema),
  proficiency: z.coerce
    .number()
    .transform((n) => Math.max(1, Math.min(5, Math.round(n)))),
});

export const bulkSkillsSaveSchema = z.object({
  skills: z.array(extractedSkillItemSchema).min(1).max(60),
});

export const educationItemSchema = z.object({
  degree: z.string().trim().min(1).max(160),
  institution: z.string().trim().max(160).default(""),
  year: z.string().trim().max(40).default(""),
});

export const experienceItemSchema = z.object({
  role: z.string().trim().min(1).max(140),
  company: z.string().trim().max(140).default(""),
  duration: z.string().trim().max(80).default(""),
  highlight: z.string().trim().max(320).default(""),
});

export const onboardingProfileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Full name is required")
    .max(100, "Full name is too long"),
  current_title: z
    .string()
    .trim()
    .max(120, "Current role is too long")
    .default(""),
  target_role: z
    .string()
    .trim()
    .min(2, "Target role is required")
    .max(120, "Target role is too long"),
  experience_level: experienceLevelSchema.default("mid"),
  linkedin_url: safeHttpUrlSchema.nullable().optional(),
  resume_summary: z.string().trim().max(800).nullable().optional(),
  education: z.array(educationItemSchema).max(10).optional(),
  experience: z.array(experienceItemSchema).max(12).optional(),
  skills: z.array(extractedSkillItemSchema).max(60).optional(),
});

export const extractedSkillsAiSchema = z.object({
  suggested_full_name: z.string().max(100).optional().default(""),
  suggested_current_role: z.string().max(120).optional().default(""),
  resume_summary: z.string().max(800).optional().default(""),
  education: z.array(educationItemSchema).max(8).optional().default([]),
  experience: z.array(experienceItemSchema).max(10).optional().default([]),
  skills: z.array(extractedSkillItemSchema).max(40),
});

// AI Structured Output Schemas
export const gapAnalysisAiSchema = z.object({
  match_score: z.number().min(0).max(100),
  analysis_summary: z.string().min(10).max(1000),
  matched_skills: z.array(
    z.object({
      skill_name: z.string().min(1).max(100),
      evidence: z.string().min(3).max(240),
    })
  ),
  missing_gaps: z.array(
    z.object({
      skill_name: z.string().min(1).max(100),
      priority: z.enum(["critical", "important", "nice_to_have"]),
      reason: z.string().min(5).max(300),
    })
  ),
});

export const projectBlueprintAiSchema = z.object({
  title: z.string().min(3).max(120),
  tagline: z.string().min(5).max(200),
  architecture_summary: z.string().min(20).max(1500),
  tech_stack: z.array(z.string().min(1).max(60)).min(2).max(12),
  core_features: z.array(z.string().min(5).max(240)).min(3).max(8),
  milestones: z
    .array(
      z.object({
        day_number: z.number().int().min(1).max(7),
        title: z.string().min(3).max(120),
        task_details: z.string().min(15).max(800),
      })
    )
    .length(7),
  interview_qa: z
    .array(
      z.object({
        question: z.string().min(10).max(300),
        focus_area: z.string().min(2).max(80),
        talking_points: z.array(z.string().min(5).max(260)).min(2).max(5),
      })
    )
    .min(5)
    .max(5),
});
