import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import { exams, examSessions, questionReports, questions, users } from "@/server/db/schema";
import { requireWebAccess } from "@/server/auth";
import { recordAuditLog } from "@/server/audit";
import { badRequest, errorResponse } from "@/server/http";

const ALLOWED_STATUSES = ["draft", "published", "live", "closed"] as const;
type ExamStatus = (typeof ALLOWED_STATUSES)[number];

export async function GET(_request: Request, context: { params: Promise<{ examId: string }> }) {
  try {
    const principal = await requireWebAccess({ roles: ["superadmin", "system_admin", "company_admin"] });
    const { examId } = await context.params;
    const db = getDb();

    const [exam] = await db
      .select()
      .from(exams)
      .where(and(eq(exams.id, examId), isNull(exams.deletedAt)))
      .limit(1);

    if (!exam) return Response.json({ error: "Exam not found" }, { status: 404 });
    if (principal.role === "company_admin" && exam.companyId !== principal.tenantId) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const examQuestions = await db
      .select()
      .from(questions)
      .where(and(eq(questions.examId, exam.id), isNull(questions.deletedAt)))
      .orderBy(asc(questions.position));

    const sessionRows = await db
      .select({
        sessionId: examSessions.id,
        candidateId: examSessions.candidateId,
        candidateName: users.fullName,
        email: users.email,
        status: examSessions.status,
        earnedPoints: examSessions.earnedPoints,
        passed: examSessions.passed,
        focusViolations: examSessions.focusViolations,
        startedAt: examSessions.startedAt,
        submittedAt: examSessions.submittedAt,
      })
      .from(examSessions)
      .innerJoin(users, eq(examSessions.candidateId, users.id))
      .where(eq(examSessions.examId, exam.id))
      .orderBy(desc(examSessions.submittedAt), desc(examSessions.startedAt));

    const reportRows = await db
      .select({
        id: questionReports.id,
        questionId: questionReports.questionId,
        questionPrompt: questions.prompt,
        candidateName: users.fullName,
        reason: questionReports.reason,
        status: questionReports.status,
        createdAt: questionReports.createdAt,
      })
      .from(questionReports)
      .innerJoin(questions, eq(questionReports.questionId, questions.id))
      .innerJoin(users, eq(questionReports.candidateId, users.id))
      .where(eq(questionReports.examId, exam.id))
      .orderBy(desc(questionReports.createdAt));

    return Response.json({
      exam,
      questions: examQuestions,
      sessions: sessionRows,
      reports: reportRows,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ examId: string }> }) {
  try {
    const principal = await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const { examId } = await context.params;
    const body = (await request.json()) as {
      status?: string;
      durationMinutes?: number;
      maxPoints?: number;
      passThreshold?: number;
      kioskMode?: boolean;
    };

    const patch: Partial<typeof exams.$inferInsert> = {};
    if (body.status !== undefined) {
      if (!ALLOWED_STATUSES.includes(body.status as ExamStatus)) {
        return badRequest("Invalid exam status");
      }
      patch.status = body.status as ExamStatus;
    }
    if (typeof body.durationMinutes === "number" && body.durationMinutes >= 1) {
      patch.durationMinutes = Math.round(body.durationMinutes);
    }
    if (typeof body.maxPoints === "number" && body.maxPoints >= 1) {
      patch.maxPoints = Math.round(body.maxPoints);
    }
    if (typeof body.passThreshold === "number" && body.passThreshold >= 0) {
      patch.passThreshold = Math.round(body.passThreshold);
    }
    if (typeof body.kioskMode === "boolean") {
      patch.kioskMode = body.kioskMode;
    }

    if (Object.keys(patch).length === 0) return badRequest("No valid fields to update");

    const [updated] = await getDb()
      .update(exams)
      .set(patch)
      .where(and(eq(exams.id, examId), isNull(exams.deletedAt)))
      .returning();

    if (!updated) return Response.json({ error: "Exam not found" }, { status: 404 });

    await recordAuditLog({
      request,
      actorId: principal.userId,
      actorRole: principal.role,
      companyId: updated.companyId,
      severity: "info",
      action: "exam.update",
      targetType: "exam",
      targetId: updated.id,
      metadata: { title: updated.title, ...patch },
    });

    return Response.json({ exam: updated });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ examId: string }> }) {
  try {
    const principal = await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const { examId } = await context.params;
    const body = (await request.json().catch(() => ({}))) as { delayHours?: number };
    const delayHours = body.delayHours === 48 ? 48 : 24;
    const now = new Date();
    const purgeAt = new Date(now.getTime() + delayHours * 3600 * 1000);

    const [updated] = await getDb()
      .update(exams)
      .set({ deletedAt: now, scheduledPurgeAt: purgeAt, status: "closed" })
      .where(and(eq(exams.id, examId), isNull(exams.deletedAt)))
      .returning();

    if (!updated) return Response.json({ error: "Exam not found" }, { status: 404 });

    await recordAuditLog({
      request,
      actorId: principal.userId,
      actorRole: principal.role,
      companyId: updated.companyId,
      severity: "warning",
      action: "exam.soft_delete",
      targetType: "exam",
      targetId: updated.id,
      metadata: { title: updated.title, delayHours, scheduledPurgeAt: purgeAt.toISOString() },
    });

    return Response.json({ deleted: true, scheduledPurgeAt: purgeAt.toISOString() });
  } catch (error) {
    return errorResponse(error);
  }
}
