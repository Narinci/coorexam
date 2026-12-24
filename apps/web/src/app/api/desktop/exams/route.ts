import { and, eq, isNull, ne } from "drizzle-orm";
import { getDb } from "@/server/db";
import { exams, examSessions } from "@/server/db/schema";
import { requireDesktopAccess } from "@/server/auth";
import { errorResponse } from "@/server/http";

export async function GET(request: Request) {
  try {
    const principal = requireDesktopAccess(request, { roles: ["candidate"] });
    if (!principal.tenantId) return Response.json({ error: "Missing tenant" }, { status: 403 });

    const db = getDb();
    const rows = await db
      .select({
        sessionId: examSessions.id,
        sessionStatus: examSessions.status,
        earnedPoints: examSessions.earnedPoints,
        passed: examSessions.passed,
        examId: exams.id,
        title: exams.title,
        description: exams.description,
        status: exams.status,
        durationMinutes: exams.durationMinutes,
        maxPoints: exams.maxPoints,
        startsAt: exams.startsAt,
        endsAt: exams.endsAt,
        showResultsImmediately: exams.showResultsImmediately,
        kioskMode: exams.kioskMode,
      })
      .from(exams)
      .leftJoin(
        examSessions,
        and(eq(examSessions.examId, exams.id), eq(examSessions.candidateId, principal.userId)),
      )
      .where(
        and(
          eq(exams.companyId, principal.tenantId),
          isNull(exams.deletedAt),
          ne(exams.status, "draft"),
        ),
      );

    return Response.json({
      exams: rows.map((row) => ({
        ...row,
        sessionId: row.sessionId ?? "",
        sessionStatus: row.sessionStatus ?? "not_started",
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
