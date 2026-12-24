import { desc, isNull } from "drizzle-orm";
import { createExamSchema, createQuestionSchema } from "@coreexam/shared";
import { getDb } from "@/server/db";
import { categories, exams, questions } from "@/server/db/schema";
import { requireWebAccess } from "@/server/auth";
import { recordAuditLog } from "@/server/audit";
import { badRequest, errorResponse } from "@/server/http";

export async function GET() {
  try {
    await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const rows = await getDb()
      .select()
      .from(exams)
      .where(isNull(exams.deletedAt))
      .orderBy(desc(exams.createdAt));
    return Response.json({ exams: rows });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const principal = await requireWebAccess({ roles: ["superadmin", "system_admin"] });
    const raw = (await request.json()) as {
      exam?: unknown;
      status?: string;
      categories?: Array<{ name: string; questionQuota?: number; quotaPoints?: number }>;
      questions?: unknown[];
    };

    const parsedExam = createExamSchema.safeParse(raw.exam);
    if (!parsedExam.success) return badRequest(parsedExam.error.issues[0]?.message ?? "Invalid exam data");

    const initialStatus = raw.status === "live" ? "live" : "draft";

    const db = getDb();
    const [createdExam] = await db
      .insert(exams)
      .values({
        companyId: parsedExam.data.companyId,
        title: parsedExam.data.title,
        description: parsedExam.data.description,
        status: initialStatus,
        durationMinutes: parsedExam.data.durationMinutes,
        maxPoints: parsedExam.data.maxPoints,
        passThreshold: parsedExam.data.passThreshold,
        startsAt: parsedExam.data.startsAt ? new Date(parsedExam.data.startsAt) : null,
        endsAt: parsedExam.data.endsAt ? new Date(parsedExam.data.endsAt) : null,
        randomizeQuestions: parsedExam.data.randomizeQuestions,
        randomizeOptions: parsedExam.data.randomizeOptions,
        showResultsImmediately: parsedExam.data.showResultsImmediately,
        kioskMode: parsedExam.data.kioskMode,
        blockTabSwitch: parsedExam.data.blockTabSwitch,
        maxViolations: parsedExam.data.maxViolations,
      })
      .returning();

    const categoryMap = new Map<string, string>();
    for (const cat of raw.categories ?? []) {
      if (!cat.name?.trim()) continue;
      const [inserted] = await db
        .insert(categories)
        .values({
          examId: createdExam.id,
          name: cat.name.trim(),
          questionQuota: cat.questionQuota ?? 0,
          quotaPoints: cat.quotaPoints ?? 0,
        })
        .returning();
      categoryMap.set(inserted.name.toLowerCase(), inserted.id);
    }

    const questionList = Array.isArray(raw.questions) ? raw.questions : [];
    for (let i = 0; i < questionList.length; i++) {
      const q = createQuestionSchema.safeParse(questionList[i]);
      if (!q.success) continue;
      const mappedCategoryId = q.data.categoryName
        ? categoryMap.get(q.data.categoryName.toLowerCase()) ?? null
        : null;
      await db.insert(questions).values({
        examId: createdExam.id,
        categoryId: mappedCategoryId,
        type: q.data.type,
        prompt: q.data.prompt,
        points: q.data.points,
        position: i,
        options: q.data.options,
        correctOptionIds: q.data.correctOptionIds,
      });
    }

    await recordAuditLog({
      request,
      actorId: principal.userId,
      actorRole: principal.role,
      companyId: createdExam.companyId,
      severity: "info",
      action: "exam.create",
      targetType: "exam",
      targetId: createdExam.id,
      metadata: { title: createdExam.title, questionCount: questionList.length, categoryCount: categoryMap.size },
    });

    return Response.json({ exam: createdExam }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
