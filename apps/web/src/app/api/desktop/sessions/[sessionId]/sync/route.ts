import { and, eq } from "drizzle-orm";
import { syncPayloadSchema } from "@coreexam/shared";
import { getDb } from "@/server/db";
import { answers, examSessions } from "@/server/db/schema";
import { requireDesktopAccess } from "@/server/auth";
import { recordAuditLog } from "@/server/audit";
import { badRequest, errorResponse } from "@/server/http";

export async function POST(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  try {
    const principal = requireDesktopAccess(request, { roles: ["candidate"] });
    const parsed = syncPayloadSchema.safeParse(await request.json());
    if (!parsed.success) return badRequest("Invalid sync payload");

    const { sessionId } = await context.params;
    const db = getDb();

    const [session] = await db
      .select()
      .from(examSessions)
      .where(and(eq(examSessions.id, sessionId), eq(examSessions.candidateId, principal.userId)))
      .limit(1);

    if (!session) return Response.json({ error: "Session not found" }, { status: 404 });
    if (session.status !== "in_progress") {
      return Response.json({ error: "Session is closed" }, { status: 409 });
    }
    if (parsed.data.syncVersion <= session.syncVersion) {
      return Response.json({ ignored: true, syncVersion: session.syncVersion });
    }

    const now = new Date();
    for (const answer of parsed.data.answers) {
      await db
        .insert(answers)
        .values({
          sessionId: session.id,
          questionId: answer.questionId,
          value: answer.value,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [answers.sessionId, answers.questionId],
          set: { value: answer.value, updatedAt: now },
        });
    }

    const nextViolations = Math.max(session.focusViolations, parsed.data.focusViolations ?? 0);
    await db
      .update(examSessions)
      .set({ syncVersion: parsed.data.syncVersion, focusViolations: nextViolations })
      .where(eq(examSessions.id, session.id));

    if (nextViolations > session.focusViolations) {
      await recordAuditLog({
        request,
        actorId: principal.userId,
        actorRole: principal.role,
        companyId: session.companyId,
        severity: "warning",
        action: "session.focus_violation",
        targetType: "exam_session",
        targetId: session.id,
        metadata: { previous: session.focusViolations, current: nextViolations },
      });
    }

    return Response.json({ ok: true, syncVersion: parsed.data.syncVersion });
  } catch (error) {
    return errorResponse(error);
  }
}
