import { z } from "zod";
import { createQuestionSchema, type CreateQuestionInput } from "./schemas";

export const candidateImportItemSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
});

export type CandidateImportItem = z.infer<typeof candidateImportItemSchema>;

export const QUESTION_IMPORT_TEMPLATE: CreateQuestionInput[] = [
  {
    type: "multiple_choice",
    prompt: "Which HTTP status code indicates an unauthenticated request?",
    points: 20,
    options: [
      { id: "a", text: "401 Unauthorized" },
      { id: "b", text: "403 Forbidden" },
      { id: "c", text: "409 Conflict" },
      { id: "d", text: "500 Internal Server Error" },
    ],
    correctOptionIds: ["a"],
  },
  {
    type: "open_text",
    prompt: "Explain how local-first answer saving prevents data loss during a network drop.",
    points: 30,
    options: [],
    correctOptionIds: [],
  },
];

export const CANDIDATE_IMPORT_TEMPLATE: CandidateImportItem[] = [
  { fullName: "Aysel Mammadova", email: "aysel@company.com" },
  { fullName: "Tural Hasanov", email: "tural@company.com" },
];

export type ParseResult<T> = { ok: true; items: T[] } | { ok: false; error: string };

export function parseQuestionsJson(rawJson: string): ParseResult<CreateQuestionInput> {
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    const validated = z.array(createQuestionSchema).min(1).safeParse(parsed);
    if (!validated.success) {
      return { ok: false, error: validated.error.issues[0]?.message ?? "Invalid questions JSON format" };
    }
    return { ok: true, items: validated.data };
  } catch {
    return { ok: false, error: "File is not valid JSON" };
  }
}

export function parseCandidatesJson(rawJson: string): ParseResult<CandidateImportItem> {
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    const validated = z.array(candidateImportItemSchema).min(1).safeParse(parsed);
    if (!validated.success) {
      return { ok: false, error: validated.error.issues[0]?.message ?? "Invalid candidates JSON format" };
    }
    const seen = new Set<string>();
    const unique: CandidateImportItem[] = [];
    for (const item of validated.data) {
      const normalized = item.email.toLowerCase();
      if (seen.has(normalized)) continue;
      seen.add(normalized);
      unique.push({ fullName: item.fullName.trim(), email: normalized });
    }
    return { ok: true, items: unique };
  } catch {
    return { ok: false, error: "File is not valid JSON" };
  }
}

export interface ResultExportRow {
  candidateName: string;
  email: string;
  autoPoints: number;
  manualPoints: number;
  maxPoints: number;
  status: string;
  submittedAt: string;
}

export function resultsToCsv(rows: ResultExportRow[]): string {
  const header = "Candidate,Email,Auto Points,Manual Points,Max Points,Status,Submitted At";
  const lines = rows.map((r) =>
    [r.candidateName, r.email, r.autoPoints, r.manualPoints, r.maxPoints, r.status, r.submittedAt]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(","),
  );
  return [header, ...lines].join("\n");
}
