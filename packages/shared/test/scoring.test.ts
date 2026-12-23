import { describe, expect, it } from "vitest";
import { computeCategoryAnalytics, scoreSubmission, validateExamForPublish } from "../src/scoring";

describe("validateExamForPublish", () => {
  it("passes when total question points exactly equal maxPoints", () => {
    const result = validateExamForPublish(
      { maxPoints: 100 },
      [
        { id: "q1", type: "multiple_choice", points: 40, options: [{ id: "a", text: "A" }, { id: "b", text: "B" }], correctOptionIds: ["a"] },
        { id: "q2", type: "open_text", points: 60 },
      ],
      [],
    );
    expect(result).toEqual({ valid: true, errors: [] });
  });

  it("fails when total question points do not match maxPoints", () => {
    const result = validateExamForPublish(
      { maxPoints: 100 },
      [{ id: "q1", type: "open_text", points: 50 }],
      [],
    );
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("validates category quota totals against maxPoints when quotas are used", () => {
    const valid = validateExamForPublish(
      { maxPoints: 100 },
      [
        { id: "q1", type: "open_text", points: 25, categoryId: "c1" },
        { id: "q2", type: "open_text", points: 25, categoryId: "c1" },
        { id: "q3", type: "open_text", points: 50, categoryId: "c2" },
      ],
      [
        { id: "c1", quotaPoints: 50 },
        { id: "c2", quotaPoints: 50 },
      ],
    );
    expect(valid).toEqual({ valid: true, errors: [] });

    const invalid = validateExamForPublish(
      { maxPoints: 100 },
      [{ id: "q1", type: "open_text", points: 50, categoryId: "c1" }],
      [{ id: "c1", quotaPoints: 80 }],
    );
    expect(invalid.valid).toBe(false);
  });

  it("fails when a multiple-choice question lacks options or a correct answer", () => {
    const result = validateExamForPublish(
      { maxPoints: 10 },
      [{ id: "q1", type: "multiple_choice", points: 10, options: [{ id: "a", text: "Only one" }], correctOptionIds: [] }],
      [],
    );
    expect(result.valid).toBe(false);
  });
});

describe("scoreSubmission", () => {
  it("scores multiple-choice answers and tracks pending manual points for open-text", () => {
    const summary = scoreSubmission(
      { maxPoints: 100, passThreshold: 50 },
      [
        { id: "q1", type: "multiple_choice", points: 30, correctOptionIds: ["a"] },
        { id: "q2", type: "multiple_choice", points: 30, correctOptionIds: ["b", "c"] },
        { id: "q3", type: "open_text", points: 40 },
      ],
      [
        { questionId: "q1", value: "a" },
        { questionId: "q2", value: ["c", "b"] },
        { questionId: "q3", value: "Detailed essay answer" },
      ],
    );
    expect(summary).toEqual({
      earnedPoints: 60,
      maxPoints: 100,
      pendingManualPoints: 40,
      passed: true,
    });
  });

  it("awards zero for partially wrong multi-select answers", () => {
    const summary = scoreSubmission(
      { maxPoints: 50, passThreshold: 30 },
      [{ id: "q1", type: "multiple_choice", points: 50, correctOptionIds: ["a", "b"] }],
      [{ questionId: "q1", value: ["a"] }],
    );
    expect(summary.earnedPoints).toBe(0);
    expect(summary.passed).toBe(false);
  });
});

describe("computeCategoryAnalytics", () => {
  it("counts correct and wrong answers per question category", () => {
    const stats = computeCategoryAnalytics(
      [
        { id: "c1", name: "Electric" },
        { id: "c2", name: "Security of Electric" },
      ],
      [
        { id: "q1", type: "multiple_choice", categoryId: "c1", correctOptionIds: ["a"] },
        { id: "q2", type: "multiple_choice", categoryId: "c2", correctOptionIds: ["b"] },
      ],
      [
        [
          { questionId: "q1", value: "a" },
          { questionId: "q2", value: "a" },
        ],
        [
          { questionId: "q1", value: "a" },
          { questionId: "q2", value: "b" },
        ],
      ],
    );

    expect(stats).toEqual([
      {
        categoryId: "c1",
        categoryName: "Electric",
        questionCount: 1,
        totalAttempts: 2,
        correctCount: 2,
        wrongCount: 0,
        accuracyPercent: 100,
      },
      {
        categoryId: "c2",
        categoryName: "Security of Electric",
        questionCount: 1,
        totalAttempts: 2,
        correctCount: 1,
        wrongCount: 1,
        accuracyPercent: 50,
      },
    ]);
  });
});
