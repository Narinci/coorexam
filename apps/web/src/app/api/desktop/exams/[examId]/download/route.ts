import { and, asc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import { exams, examSessions, questions } from "@/server/db/schema";
import { requireDesktopAccess } from "@/server/auth";
import { errorResponse } from "@/server/http";

export async function GET(request: Request, context: { params: Promise<{ examId: string }> }) {
  try {
    const principal = requireDesktopAccess(request, { roles: ["candidate"] });
    if (!principal.tenantId) return Response.json({ error: "Missing tenant" }, { status: 403 });

    const { examId } = await context.params;
    const db = getDb();

    const [exam] = await db
      .select()
      .from(exams)
      .where(and(eq(exams.id, examId), eq(exams.companyId, principal.tenantId), isNull(exams.deletedAt)))
      .limit(1);
    if (!exam) return Response.json({ error: "Exam not found" }, { status: 404 });
    if (exam.status !== "live") {
      return Response.json({ error: "Exam is not currently live" }, { status: 403 });
    }

    let [session] = await db
      .select()
      .from(examSessions)
      .where(
        and(
          eq(examSessions.examId, examId),
          eq(examSessions.candidateId, principal.userId),
          eq(examSessions.companyId, principal.tenantId),
        ),
      )
      .limit(1);

    if (session && (session.status === "submitted" || session.status === "expired")) {
      return Response.json({ error: "Retakes are not permitted" }, { status: 409 });
    }

    const now = new Date();
    if (!session) {
      const endsAt = new Date(now.getTime() + exam.durationMinutes * 60_000);
      const [created] = await db
        .insert(examSessions)
        .values({
          examId: exam.id,
          candidateId: principal.userId,
          companyId: principal.tenantId,
          status: "in_progress",
          startedAt: now,
          endsAt,
        })
        .returning();
      session = created;
    } else if (session.status === "not_started") {
      const endsAt = new Date(now.getTime() + (exam.durationMinutes + session.extraMinutes) * 60_000);
      const [updated] = await db
        .update(examSessions)
        .set({ status: "in_progress", startedAt: now, endsAt })
        .where(eq(examSessions.id, session.id))
        .returning();
      session = updated;
    }

    const questionRows = await db
      .select({
        id: questions.id,
        type: questions.type,
        prompt: questions.prompt,
        points: questions.points,
        position: questions.position,
        options: questions.options,
      })
      .from(questions)
      .where(and(eq(questions.examId, examId), isNull(questions.deletedAt)))
      .orderBy(asc(questions.position));

    return Response.json({
      sessionId: session.id,
      syncVersion: session.syncVersion,
      startedAt: session.startedAt,
      endsAt: session.endsAt,
      exam: {
        id: exam.id,
        title: exam.title,
        durationMinutes: exam.durationMinutes,
        maxPoints: exam.maxPoints,
        kioskMode: exam.kioskMode,
        showResultsImmediately: exam.showResultsImmediately,
      },
      questions: questionRows,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
