import { and, eq, isNull } from "drizzle-orm";
import { scoreSubmission, syncPayloadSchema } from "@coreexam/shared";
import { getDb } from "@/server/db";
import { answers, exams, examSessions, questions } from "@/server/db/schema";
import { requireDesktopAccess } from "@/server/auth";
import { errorResponse } from "@/server/http";

export async function POST(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  try {
    const principal = requireDesktopAccess(request, { roles: ["candidate"] });
    const { sessionId } = await context.params;
    const db = getDb();

    const [session] = await db
      .select()
      .from(examSessions)
      .where(and(eq(examSessions.id, sessionId), eq(examSessions.candidateId, principal.userId)))
      .limit(1);

    if (!session) return Response.json({ error: "Session not found" }, { status: 404 });
    if (session.status === "submitted" || session.status === "expired") {
      return Response.json({ alreadySubmitted: true, earnedPoints: session.earnedPoints, passed: session.passed });
    }

    const body = await request.json().catch(() => null);
    const parsed = syncPayloadSchema.safeParse(body);
    const now = new Date();
    if (parsed.success && parsed.data.syncVersion > session.syncVersion) {
      for (const answer of parsed.data.answers) {
        await db
          .insert(answers)
          .values({ sessionId: session.id, questionId: answer.questionId, value: answer.value, updatedAt: now })
          .onConflictDoUpdate({
            target: [answers.sessionId, answers.questionId],
            set: { value: answer.value, updatedAt: now },
          });
      }
    }

    const [exam] = await db.select().from(exams).where(eq(exams.id, session.examId)).limit(1);
    if (!exam) return Response.json({ error: "Exam not found" }, { status: 404 });

    const examQuestions = await db
      .select()
      .from(questions)
      .where(and(eq(questions.examId, exam.id), isNull(questions.deletedAt)));
    const savedAnswers = await db.select().from(answers).where(eq(answers.sessionId, session.id));

    const summary = scoreSubmission(
      { maxPoints: exam.maxPoints, passThreshold: exam.passThreshold },
      examQuestions,
      savedAnswers.map((a) => ({ questionId: a.questionId, value: a.value })),
    );

    await db
      .update(examSessions)
      .set({
        status: "submitted",
        submittedAt: now,
        earnedPoints: summary.earnedPoints,
        passed: summary.passed,
      })
      .where(eq(examSessions.id, session.id));

    return Response.json({
      submitted: true,
      result: exam.showResultsImmediately ? summary : null,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
