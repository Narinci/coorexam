import { sql } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { QuestionOption } from "@coreexam/shared";

export const roleEnum = pgEnum("role", ["superadmin", "system_admin", "company_admin", "candidate"]);
export const examStatusEnum = pgEnum("exam_status", ["draft", "published", "live", "closed"]);
export const sessionStatusEnum = pgEnum("session_status", ["not_started", "in_progress", "submitted", "expired"]);
export const questionTypeEnum = pgEnum("question_type", ["multiple_choice", "open_text"]);
export const reportStatusEnum = pgEnum("report_status", ["open", "resolved"]);
export const auditSeverityEnum = pgEnum("audit_severity", ["info", "warning", "critical"]);

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logoUrl: text("logo_url"),
  accentColor: text("accent_color").notNull().default("#f05a1a"),
  loginHeadline: text("login_headline").notNull().default(""),
  loginMessage: text("login_message").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  scheduledPurgeAt: timestamp("scheduled_purge_at", { withTimezone: true }),
});

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").references(() => organizations.id),
    email: text("email").notNull().unique(),
    fullName: text("full_name").notNull(),
    role: roleEnum("role").notNull(),
    passwordHash: text("password_hash"),
    accessCodeHash: text("access_code_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("users_single_superadmin_idx")
      .on(table.role)
      .where(sql`${table.role} = 'superadmin'`),
  ],
);

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tenantId: uuid("tenant_id").references(() => organizations.id),
  role: roleEnum("role").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const refreshTokens = pgTable("refresh_tokens", {
  id: uuid("id").primaryKey(),
  familyId: uuid("family_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tenantId: uuid("tenant_id").references(() => organizations.id),
  role: roleEnum("role").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
});

export const exams = pgTable("exams", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => organizations.id),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  status: examStatusEnum("status").notNull().default("draft"),
  durationMinutes: integer("duration_minutes").notNull(),
  maxPoints: integer("max_points").notNull(),
  passThreshold: integer("pass_threshold").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  randomizeQuestions: boolean("randomize_questions").notNull().default(true),
  randomizeOptions: boolean("randomize_options").notNull().default(true),
  showResultsImmediately: boolean("show_results_immediately").notNull().default(false),
  kioskMode: boolean("kiosk_mode").notNull().default(true),
  blockTabSwitch: boolean("block_tab_switch").notNull().default(true),
  maxViolations: integer("max_violations").notNull().default(3),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  scheduledPurgeAt: timestamp("scheduled_purge_at", { withTimezone: true }),
});

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  examId: uuid("exam_id").notNull().references(() => exams.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  quotaPoints: integer("quota_points").notNull().default(0),
});

export const questions = pgTable("questions", {
  id: uuid("id").defaultRandom().primaryKey(),
  examId: uuid("exam_id").notNull().references(() => exams.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
  type: questionTypeEnum("type").notNull(),
  prompt: text("prompt").notNull(),
  points: integer("points").notNull(),
  position: integer("position").notNull().default(0),
  options: jsonb("options").$type<QuestionOption[]>().notNull().default([]),
  correctOptionIds: jsonb("correct_option_ids").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  scheduledPurgeAt: timestamp("scheduled_purge_at", { withTimezone: true }),
});

export const examSessions = pgTable(
  "exam_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    examId: uuid("exam_id").notNull().references(() => exams.id),
    candidateId: uuid("candidate_id").notNull().references(() => users.id),
    companyId: uuid("company_id").notNull().references(() => organizations.id),
    status: sessionStatusEnum("status").notNull().default("not_started"),
    syncVersion: integer("sync_version").notNull().default(0),
    focusViolations: integer("focus_violations").notNull().default(0),
    extraMinutes: integer("extra_minutes").notNull().default(0),
    earnedPoints: integer("earned_points"),
    passed: boolean("passed"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("exam_sessions_one_active_idx")
      .on(table.examId, table.candidateId)
      .where(sql`${table.status} = 'in_progress'`),
  ],
);

export const answers = pgTable(
  "answers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id").notNull().references(() => examSessions.id, { onDelete: "cascade" }),
    questionId: uuid("question_id").notNull().references(() => questions.id),
    value: jsonb("value").$type<string | string[]>().notNull(),
    manualPoints: integer("manual_points"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("answers_session_question_idx").on(table.sessionId, table.questionId)],
);

export const questionReports = pgTable("question_reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  examId: uuid("exam_id").notNull().references(() => exams.id),
  questionId: uuid("question_id").notNull().references(() => questions.id),
  candidateId: uuid("candidate_id").notNull().references(() => users.id),
  companyId: uuid("company_id").notNull().references(() => organizations.id),
  reason: text("reason").notNull(),
  status: reportStatusEnum("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  actorEmail: text("actor_email").notNull().default("unknown"),
  actorRole: text("actor_role").notNull().default("anonymous"),
  companyId: uuid("company_id").references(() => organizations.id, { onDelete: "set null" }),
  severity: auditSeverityEnum("severity").notNull().default("info"),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  ipAddress: text("ip_address").notNull(),
  userAgent: text("user_agent").notNull(),
  deviceType: text("device_type").notNull(),
  os: text("os").notNull(),
  browser: text("browser").notNull(),
  country: text("country"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  prevHash: text("prev_hash").notNull(),
  entryHash: text("entry_hash").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
