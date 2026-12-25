import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { computeCategoryAnalytics } from "@coreexam/shared";
import { getDb } from "@/server/db";
import { answers, categories, exams, examSessions, organizations, questions, users } from "@/server/db/schema";
import { requireWebAccess } from "@/server/auth";
import { errorResponse } from "@/server/http";

export async function GET(request: Request) {
  try {
    const principal = await requireWebAccess({ roles: ["superadmin", "system_admin", "company_admin"] });
    const url = new URL(request.url);
    const slug = url.searchParams.get("companySlug");
    const db = getDb();

    let org:
      | { id: string; name: string; slug: string; accentColor: string }
      | undefined;

    if (slug && (principal.role === "superadmin" || principal.role === "system_admin")) {
      const [found] = await db
        .select({
          id: organizations.id,
          name: organizations.name,
          slug: organizations.slug,
          accentColor: organizations.accentColor,
        })
        .from(organizations)
        .where(and(eq(organizations.slug, slug), isNull(organizations.deletedAt)))
        .limit(1);
      org = found;
    } else if (principal.tenantId) {
      const [found] = await db
        .select({
          id: organizations.id,
          name: organizations.name,
          slug: organizations.slug,
          accentColor: organizations.accentColor,
        })
        .from(organizations)
        .where(and(eq(organizations.id, principal.tenantId), isNull(organizations.deletedAt)))
        .limit(1);
      org = found;
    }

    if (!org) {
      return Response.json({
        company: null,
        stats: {
          candidateCount: 0,
          examCount: 0,
          submittedCount: 0,
          passedCount: 0,
          passRate: 0,
          averageScorePct: 0,
          totalViolations: 0,
        },
        exams: [],
        results: [],
        categoryStats: [],
      });
    }

    const [companyExams, companyCandidates] = await Promise.all([
      db
        .select()
        .from(exams)
        .where(and(eq(exams.companyId, org.id), isNull(exams.deletedAt)))
        .orderBy(desc(exams.createdAt)),
      db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.companyId, org.id), eq(users.role, "candidate"))),
    ]);

    const examIds = companyExams.map((e) => e.id);
    const sessionRows =
      examIds.length > 0
        ? await db
            .select({
              sessionId: examSessions.id,
              examId: examSessions.examId,
              examTitle: exams.title,
              maxPoints: exams.maxPoints,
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
            .innerJoin(exams, eq(examSessions.examId, exams.id))
            .innerJoin(users, eq(examSessions.candidateId, users.id))
            .where(inArray(examSessions.examId, examIds))
            .orderBy(desc(examSessions.submittedAt), desc(examSessions.startedAt))
        : [];

    const submitted = sessionRows.filter((s) => s.status === "submitted" || s.status === "expired");
    const passedCount = submitted.filter((s) => s.passed === true).length;
    const passRate = submitted.length > 0 ? Math.round((passedCount / submitted.length) * 100) : 0;
    const averageScorePct =
      submitted.length > 0
        ? Math.round(
            submitted.reduce(
              (acc, s) => acc + (s.maxPoints > 0 ? ((s.earnedPoints ?? 0) / s.maxPoints) * 100 : 0),
              0,
            ) / submitted.length,
          )
        : 0;
    const totalViolations = sessionRows.reduce((acc, s) => acc + s.focusViolations, 0);

    const examSummaries = companyExams.map((e) => {
      const forExam = sessionRows.filter((s) => s.examId === e.id);
      const subForExam = forExam.filter((s) => s.status === "submitted" || s.status === "expired");
      return {
        id: e.id,
        title: e.title,
        status: e.status,
        durationMinutes: e.durationMinutes,
        maxPoints: e.maxPoints,
        kioskMode: e.kioskMode,
        enrolledCount: forExam.length,
        submittedCount: subForExam.length,
        passedCount: subForExam.filter((s) => s.passed === true).length,
      };
    });

    let categoryStats: ReturnType<typeof computeCategoryAnalytics> = [];
    if (examIds.length > 0) {
      const [allCats, allQuestions] = await Promise.all([
        db.select().from(categories).where(inArray(categories.examId, examIds)),
        db
          .select()
          .from(questions)
          .where(and(inArray(questions.examId, examIds), isNull(questions.deletedAt))),
      ]);
      const submittedIds = submitted.map((s) => s.sessionId);
      const allAnswers =
        submittedIds.length > 0
          ? await db.select().from(answers).where(inArray(answers.sessionId, submittedIds))
          : [];
      const answersBySession = new Map<string, Array<{ questionId: string; value: string | string[] }>>();
      for (const a of allAnswers) {
        const list = answersBySession.get(a.sessionId) ?? [];
        list.push({ questionId: a.questionId, value: a.value });
        answersBySession.set(a.sessionId, list);
      }
      categoryStats = computeCategoryAnalytics(
        allCats,
        allQuestions,
        submittedIds.map((id) => answersBySession.get(id) ?? []),
      );
    }

    return Response.json({
      company: org,
      stats: {
        candidateCount: companyCandidates.length,
        examCount: companyExams.length,
        submittedCount: submitted.length,
        passedCount,
        passRate,
        averageScorePct,
        totalViolations,
      },
      exams: examSummaries,
      results: submitted,
      categoryStats,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
