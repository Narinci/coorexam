import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { AuditSeverity, ExamStatus, QuestionOption, QuestionType, ReportStatus, Role, SessionStatus } from "@coreexam/shared";

const uuidColumn = (name: string) =>
  text(name)
    .primaryKey()
    .$defaultFn(() => randomUUID());

const utcNow = () => new Date();

export const organizations = sqliteTable("organizations", {
  id: uuidColumn("id"),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logoUrl: text("logo_url"),
  accentColor: text("accent_color").notNull().default("#f05a1a"),
  loginHeadline: text("login_headline").notNull().default(""),
  loginMessage: text("login_message").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(utcNow).notNull(),
  deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
  scheduledPurgeAt: integer("scheduled_purge_at", { mode: "timestamp_ms" }),
});

export const users = sqliteTable(
  "users",
  {
    id: uuidColumn("id"),
    companyId: text("company_id").references(() => organizations.id),
    email: text("email").notNull().unique(),
    fullName: text("full_name").notNull(),
    role: text("role").$type<Role>().notNull(),
    passwordHash: text("password_hash"),
    accessCodeHash: text("access_code_hash"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(utcNow).notNull(),
  },
  (table) => [
    uniqueIndex("users_single_superadmin_idx")
      .on(table.role)
      .where(sql`${table.role} = 'superadmin'`),
  ],
);

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tenantId: text("tenant_id").references(() => organizations.id),
  role: text("role").$type<Role>().notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});

export const refreshTokens = sqliteTable("refresh_tokens", {
  id: text("id").primaryKey(),
  familyId: text("family_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tenantId: text("tenant_id").references(() => organizations.id),
  role: text("role").$type<Role>().notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  revokedAt: integer("revoked_at", { mode: "timestamp_ms" }),
});

export const exams = sqliteTable("exams", {
  id: uuidColumn("id"),
  companyId: text("company_id").notNull().references(() => organizations.id),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  status: text("status").$type<ExamStatus>().notNull().default("draft"),
  durationMinutes: integer("duration_minutes").notNull(),
  maxPoints: integer("max_points").notNull(),
  passThreshold: integer("pass_threshold").notNull(),
  startsAt: integer("starts_at", { mode: "timestamp_ms" }),
  endsAt: integer("ends_at", { mode: "timestamp_ms" }),
  randomizeQuestions: integer("randomize_questions", { mode: "boolean" }).notNull().default(true),
  randomizeOptions: integer("randomize_options", { mode: "boolean" }).notNull().default(true),
  showResultsImmediately: integer("show_results_immediately", { mode: "boolean" }).notNull().default(false),
  kioskMode: integer("kiosk_mode", { mode: "boolean" }).notNull().default(true),
  blockTabSwitch: integer("block_tab_switch", { mode: "boolean" }).notNull().default(true),
  maxViolations: integer("max_violations").notNull().default(3),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(utcNow).notNull(),
  deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
  scheduledPurgeAt: integer("scheduled_purge_at", { mode: "timestamp_ms" }),
});

export const categories = sqliteTable("categories", {
  id: uuidColumn("id"),
  examId: text("exam_id").notNull().references(() => exams.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  questionQuota: integer("question_quota").notNull().default(0),
  quotaPoints: integer("quota_points").notNull().default(0),
});

export const questions = sqliteTable("questions", {
  id: uuidColumn("id"),
  examId: text("exam_id").notNull().references(() => exams.id, { onDelete: "cascade" }),
  categoryId: text("category_id").references(() => categories.id, { onDelete: "set null" }),
  type: text("type").$type<QuestionType>().notNull(),
  prompt: text("prompt").notNull(),
  points: integer("points").notNull(),
  position: integer("position").notNull().default(0),
  options: text("options", { mode: "json" }).$type<QuestionOption[]>().notNull().default([]),
  correctOptionIds: text("correct_option_ids", { mode: "json" }).$type<string[]>().notNull().default([]),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(utcNow).notNull(),
  deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
  scheduledPurgeAt: integer("scheduled_purge_at", { mode: "timestamp_ms" }),
});

export const examSessions = sqliteTable(
  "exam_sessions",
  {
    id: uuidColumn("id"),
    examId: text("exam_id").notNull().references(() => exams.id),
    candidateId: text("candidate_id").notNull().references(() => users.id),
    companyId: text("company_id").notNull().references(() => organizations.id),
    status: text("status").$type<SessionStatus>().notNull().default("not_started"),
    syncVersion: integer("sync_version").notNull().default(0),
    focusViolations: integer("focus_violations").notNull().default(0),
    extraMinutes: integer("extra_minutes").notNull().default(0),
    earnedPoints: integer("earned_points"),
    passed: integer("passed", { mode: "boolean" }),
    startedAt: integer("started_at", { mode: "timestamp_ms" }),
    endsAt: integer("ends_at", { mode: "timestamp_ms" }),
    submittedAt: integer("submitted_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    uniqueIndex("exam_sessions_one_active_idx")
      .on(table.examId, table.candidateId)
      .where(sql`${table.status} = 'in_progress'`),
  ],
);

export const answers = sqliteTable(
  "answers",
  {
    id: uuidColumn("id"),
    sessionId: text("session_id").notNull().references(() => examSessions.id, { onDelete: "cascade" }),
    questionId: text("question_id").notNull().references(() => questions.id),
    value: text("value", { mode: "json" }).$type<string | string[]>().notNull(),
    manualPoints: integer("manual_points"),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).$defaultFn(utcNow).notNull(),
  },
  (table) => [uniqueIndex("answers_session_question_idx").on(table.sessionId, table.questionId)],
);

export const questionReports = sqliteTable("question_reports", {
  id: uuidColumn("id"),
  examId: text("exam_id").notNull().references(() => exams.id),
  questionId: text("question_id").notNull().references(() => questions.id),
  candidateId: text("candidate_id").notNull().references(() => users.id),
  companyId: text("company_id").notNull().references(() => organizations.id),
  reason: text("reason").notNull(),
  status: text("status").$type<ReportStatus>().notNull().default("open"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(utcNow).notNull(),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: uuidColumn("id"),
  actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
  actorEmail: text("actor_email").notNull().default("unknown"),
  actorRole: text("actor_role").notNull().default("anonymous"),
  companyId: text("company_id").references(() => organizations.id, { onDelete: "set null" }),
  severity: text("severity").$type<AuditSeverity>().notNull().default("info"),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  ipAddress: text("ip_address").notNull(),
  userAgent: text("user_agent").notNull(),
  deviceType: text("device_type").notNull(),
  os: text("os").notNull(),
  browser: text("browser").notNull(),
  country: text("country"),
  metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
  prevHash: text("prev_hash").notNull(),
  entryHash: text("entry_hash").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(utcNow).notNull(),
});

export const blockedTargets = sqliteTable(
  "blocked_targets",
  {
    id: uuidColumn("id"),
    type: text("type").$type<"ip" | "email">().notNull(),
    value: text("value").notNull(),
    reason: text("reason").notNull().default("Blocked by administrator"),
    blockedBy: text("blocked_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).$defaultFn(utcNow).notNull(),
  },
  (table) => [uniqueIndex("blocked_targets_type_value_idx").on(table.type, table.value)],
);
