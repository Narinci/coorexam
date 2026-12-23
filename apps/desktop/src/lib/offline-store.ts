import type { Answer } from "@coreexam/shared";

export interface LocalExamDraft {
  sessionId: string;
  examId: string;
  syncVersion: number;
  lastSyncedVersion: number;
  focusViolations: number;
  answers: Record<string, string | string[]>;
  pendingSubmit: boolean;
}

const PREFIX = "coorexam_draft_";

export function loadDraft(sessionId: string, examId: string): LocalExamDraft {
  try {
    const raw = localStorage.getItem(`${PREFIX}${sessionId}`);
    if (raw) return JSON.parse(raw) as LocalExamDraft;
  } catch {
  }
  return {
    sessionId,
    examId,
    syncVersion: 0,
    lastSyncedVersion: 0,
    focusViolations: 0,
    answers: {},
    pendingSubmit: false,
  };
}

export function saveLocalAnswer(draft: LocalExamDraft, questionId: string, value: string | string[]): LocalExamDraft {
  const next: LocalExamDraft = {
    ...draft,
    syncVersion: draft.syncVersion + 1,
    answers: { ...draft.answers, [questionId]: value },
  };
  localStorage.setItem(`${PREFIX}${draft.sessionId}`, JSON.stringify(next));
  return next;
}

export function recordFocusViolation(draft: LocalExamDraft): LocalExamDraft {
  const next: LocalExamDraft = {
    ...draft,
    syncVersion: draft.syncVersion + 1,
    focusViolations: draft.focusViolations + 1,
  };
  localStorage.setItem(`${PREFIX}${draft.sessionId}`, JSON.stringify(next));
  return next;
}

export function markSynced(draft: LocalExamDraft, version: number): LocalExamDraft {
  const next: LocalExamDraft = { ...draft, lastSyncedVersion: Math.max(draft.lastSyncedVersion, version) };
  localStorage.setItem(`${PREFIX}${draft.sessionId}`, JSON.stringify(next));
  return next;
}

export function markPendingSubmit(draft: LocalExamDraft): LocalExamDraft {
  const next: LocalExamDraft = { ...draft, pendingSubmit: true };
  localStorage.setItem(`${PREFIX}${draft.sessionId}`, JSON.stringify(next));
  return next;
}

export function toAnswerList(draft: LocalExamDraft): Answer[] {
  return Object.entries(draft.answers).map(([questionId, value]) => ({ questionId, value }));
}
