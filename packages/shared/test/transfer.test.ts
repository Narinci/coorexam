import { describe, expect, it } from "vitest";
import { canPurgeNow, computeScheduledPurgeAt } from "../src/retention";
import {
  CANDIDATE_IMPORT_TEMPLATE,
  QUESTION_IMPORT_TEMPLATE,
  parseCandidatesJson,
  parseQuestionsJson,
} from "../src/transfer";

describe("deletion retention window", () => {
  it("computes scheduled purge date from retention hours and enforces cooling period", () => {
    const deletedAt = new Date("2026-12-24T10:00:00Z");
    const purgeAt = computeScheduledPurgeAt(deletedAt, 24);
    expect(purgeAt.toISOString()).toBe("2026-12-25T10:00:00.000Z");

    expect(canPurgeNow(purgeAt, new Date("2026-12-24T23:59:59Z"))).toBe(false);
    expect(canPurgeNow(purgeAt, new Date("2026-12-25T10:00:00Z"))).toBe(true);
  });
});

describe("JSON import templates and validation", () => {
  it("accepts the built-in question template JSON", () => {
    const result = parseQuestionsJson(JSON.stringify(QUESTION_IMPORT_TEMPLATE));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.items.length).toBe(2);
    }
  });

  it("rejects malformed question JSON", () => {
    const result = parseQuestionsJson('{"not":"an array"}');
    expect(result.ok).toBe(false);
  });

  it("accepts and deduplicates candidates JSON", () => {
    const raw = JSON.stringify([
      ...CANDIDATE_IMPORT_TEMPLATE,
      CANDIDATE_IMPORT_TEMPLATE[0],
    ]);
    const result = parseCandidatesJson(raw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.items.length).toBe(CANDIDATE_IMPORT_TEMPLATE.length);
    }
  });
});
