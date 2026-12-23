import { reportQuestionSchema } from "@coreexam/shared";
import { getDb } from "@/server/db";
import { questionReports } from "@/server/db/schema";
import { requireDesktopAccess } from "@/server/auth";
import { badRequest, errorResponse } from "@/server/http";

export async function POST(request: Request) {
  try {
    const principal = requireDesktopAccess(request, { roles: ["candidate"] });
    if (!principal.tenantId) return Response.json({ error: "Missing tenant" }, { status: 403 });

    const parsed = reportQuestionSchema.safeParse(await request.json());
    if (!parsed.success) return badRequest("Invalid report payload");

    const [created] = await getDb()
      .insert(questionReports)
      .values({
        examId: parsed.data.examId,
        questionId: parsed.data.questionId,
        candidateId: principal.userId,
        companyId: principal.tenantId,
        reason: parsed.data.reason,
      })
      .returning({ id: questionReports.id });

    return Response.json({ id: created.id }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
