import { z } from "zod";
import { questionTypes, roles } from "./index";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  organizationSlug: z.string().min(1).optional(),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

export const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const organizationSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(64).regex(/^[a-z0-9-]+$/),
  logoUrl: z.string().url().optional().nullable(),
  accentColor: hexColorSchema.optional().default("#f05a1a"),
  loginHeadline: z.string().max(160).optional().default(""),
  loginMessage: z.string().max(400).optional().default(""),
});

export const createUserSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2).max(120),
  role: z.enum(roles),
  companyId: z.string().uuid().nullable().optional(),
  password: z.string().min(8).max(128).optional(),
});

export const createExamSchema = z.object({
  companyId: z.string().min(1),
  title: z.string().min(2).max(160),
  description: z.string().max(2000).optional().default(""),
  durationMinutes: z.number().int().min(1).max(10080),
  maxPoints: z.number().int().min(1).max(10000),
  passThreshold: z.number().int().min(0).max(10000),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  randomizeQuestions: z.boolean().optional().default(true),
  randomizeOptions: z.boolean().optional().default(true),
  showResultsImmediately: z.boolean().optional().default(false),
  kioskMode: z.boolean().optional().default(true),
  blockTabSwitch: z.boolean().optional().default(true),
  maxViolations: z.number().int().min(1).max(20).optional().default(3),
});

export const questionOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

export const createQuestionSchema = z.object({
  type: z.enum(questionTypes),
  prompt: z.string().min(1),
  points: z.number().int().min(1),
  categoryId: z.string().nullable().optional(),
  categoryName: z.string().max(120).optional(),
  options: z.array(questionOptionSchema).optional().default([]),
  correctOptionIds: z.array(z.string()).optional().default([]),
});

export const answerSchema = z.object({
  questionId: z.string().min(1),
  value: z.union([z.string(), z.array(z.string())]),
});

export const syncPayloadSchema = z.object({
  syncVersion: z.number().int().positive(),
  answers: z.array(answerSchema),
  focusViolations: z.number().int().min(0).optional(),
});

export const reportQuestionSchema = z.object({
  examId: z.string().min(1),
  questionId: z.string().min(1),
  reason: z.string().min(4).max(1000),
});

export const bulkCandidatesSchema = z.object({
  companySlug: z.string().min(1),
  candidates: z
    .array(
      z.object({
        fullName: z.string().min(2).max(120),
        email: z.string().email(),
        password: z.string().min(4).max(64).optional(),
      }),
    )
    .min(1)
    .max(500),
});

export const blockTargetSchema = z.object({
  type: z.enum(["ip", "email"]),
  value: z.string().min(3).max(160),
  reason: z.string().max(300).optional().default("Blocked by administrator"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type OrganizationInput = z.infer<typeof organizationSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type CreateExamInput = z.infer<typeof createExamSchema>;
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type Answer = z.infer<typeof answerSchema>;
export type SyncPayload = z.infer<typeof syncPayloadSchema>;
export type ReportQuestionInput = z.infer<typeof reportQuestionSchema>;
