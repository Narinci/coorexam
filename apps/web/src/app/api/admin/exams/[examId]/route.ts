import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import { exams } from "@/server/db/schema";
import { requireWebAccess } from "@/server/auth";
import { recordAuditLog } from "@/server/audit";
import { badRequest, errorResponse } from "@/server/http";

const ALLOWED_STATUSES = ["draft", "published", "live", "closed"] as const;
type ExamStatus = (typeof ALLOWED_STATUSES)[number];

export async function PATCH(request: Request, context: { params: Promise<{ examId: string }> }) {
  try {
    const principal = await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const { examId } = await context.params;
    const body = (await request.json()) as { status?: string };
    if (!body.status || !ALLOWED_STATUSES.includes(body.status as ExamStatus)) {
      return badRequest("Invalid exam status");
    }

    const [updated] = await getDb()
      .update(exams)
      .set({ status: body.status as ExamStatus })
      .where(and(eq(exams.id, examId), isNull(exams.deletedAt)))
      .returning();

    if (!updated) return Response.json({ error: "Exam not found" }, { status: 404 });

    await recordAuditLog({
      request,
      actorId: principal.userId,
      actorRole: principal.role,
      companyId: updated.companyId,
      severity: "info",
      action: "exam.status_update",
      targetType: "exam",
      targetId: updated.id,
      metadata: { title: updated.title, status: updated.status },
    });

    return Response.json({ exam: updated });
  } catch (error) {
    return errorResponse(error);
  }
}
