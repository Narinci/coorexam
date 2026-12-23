import type { Answer } from "./schemas";
import type { QuestionType } from "./status";

export interface QuestionOption {
  id: string;
  text: string;
}

export interface PublishQuestionInput {
  id: string;
  type: QuestionType;
  points: number;
  categoryId?: string | null;
  options?: QuestionOption[];
  correctOptionIds?: string[];
}

export interface CategoryQuotaInput {
  id: string;
  quotaPoints: number;
}

export interface PublishValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateExamForPublish(
  exam: { maxPoints: number },
  questions: PublishQuestionInput[],
  categories: CategoryQuotaInput[],
): PublishValidationResult {
  const errors: string[] = [];

  if (exam.maxPoints <= 0) {
    errors.push("Exam maxPoints must be greater than zero");
  }
  if (questions.length === 0) {
    errors.push("Exam must contain at least one question");
  }

  for (const question of questions) {
    if (question.points <= 0) {
      errors.push(`Question ${question.id} must have positive points`);
    }
    if (question.type === "multiple_choice") {
      if (!question.options || question.options.length < 2) {
        errors.push(`Question ${question.id} must have at least two options`);
      }
      if (!question.correctOptionIds || question.correctOptionIds.length === 0) {
        errors.push(`Question ${question.id} must mark at least one correct option`);
      }
    }
  }

  const activeQuotas = categories.filter((c) => c.quotaPoints > 0);
  if (activeQuotas.length > 0) {
    const quotaSum = activeQuotas.reduce((sum, c) => sum + c.quotaPoints, 0);
    if (quotaSum !== exam.maxPoints) {
      errors.push(`Category quota total (${quotaSum}) must equal exam maxPoints (${exam.maxPoints})`);
    }
    for (const category of activeQuotas) {
      const available = questions
        .filter((q) => q.categoryId === category.id)
        .reduce((sum, q) => sum + q.points, 0);
      if (available < category.quotaPoints) {
        errors.push(`Category ${category.id} has ${available} points available but requires ${category.quotaPoints}`);
      }
    }
  } else {
    const totalPoints = questions.reduce((sum, q) => sum + q.points, 0);
    if (totalPoints !== exam.maxPoints) {
      errors.push(`Total question points (${totalPoints}) must equal exam maxPoints (${exam.maxPoints})`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export interface ScoreSummary {
  earnedPoints: number;
  maxPoints: number;
  pendingManualPoints: number;
  passed: boolean;
}

export function scoreSubmission(
  exam: { maxPoints: number; passThreshold: number },
  questions: Array<{ id: string; type: QuestionType; points: number; correctOptionIds?: string[] }>,
  answers: Answer[],
): ScoreSummary {
  const answerMap = new Map(answers.map((a) => [a.questionId, a.value]));
  let earnedPoints = 0;
  let pendingManualPoints = 0;

  for (const question of questions) {
    if (question.type === "open_text") {
      pendingManualPoints += question.points;
      continue;
    }
    const given = answerMap.get(question.id);
    const expected = [...(question.correctOptionIds ?? [])].sort();
    const normalized = Array.isArray(given) ? [...given].sort() : given ? [given] : [];
    const exactMatch =
      expected.length > 0 &&
      expected.length === normalized.length &&
      expected.every((value, idx) => value === normalized[idx]);
    if (exactMatch) {
      earnedPoints += question.points;
    }
  }

  return {
    earnedPoints,
    maxPoints: exam.maxPoints,
    pendingManualPoints,
    passed: earnedPoints >= exam.passThreshold,
  };
}

export interface CategoryAnalytics {
  categoryId: string;
  categoryName: string;
  questionCount: number;
  totalAttempts: number;
  correctCount: number;
  wrongCount: number;
  accuracyPercent: number;
}

export function computeCategoryAnalytics(
  categories: Array<{ id: string; name: string }>,
  questions: Array<{ id: string; type: QuestionType; categoryId?: string | null; correctOptionIds?: string[] }>,
  submissions: Answer[][],
): CategoryAnalytics[] {
  return categories.map((cat) => {
    const catQuestions = questions.filter((q) => q.categoryId === cat.id && q.type === "multiple_choice");
    let totalAttempts = 0;
    let correctCount = 0;

    for (const submission of submissions) {
      const answerMap = new Map(submission.map((a) => [a.questionId, a.value]));
      for (const q of catQuestions) {
        totalAttempts += 1;
        const given = answerMap.get(q.id);
        const expected = [...(q.correctOptionIds ?? [])].sort();
        const normalized = Array.isArray(given) ? [...given].sort() : given ? [given] : [];
        const isCorrect =
          expected.length > 0 &&
          expected.length === normalized.length &&
          expected.every((v, idx) => v === normalized[idx]);
        if (isCorrect) correctCount += 1;
      }
    }

    const wrongCount = totalAttempts - correctCount;
    return {
      categoryId: cat.id,
      categoryName: cat.name,
      questionCount: questions.filter((q) => q.categoryId === cat.id).length,
      totalAttempts,
      correctCount,
      wrongCount,
      accuracyPercent: totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0,
    };
  });
}
