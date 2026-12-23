export const examStatuses = ["draft", "published", "live", "closed"] as const;
export const sessionStatuses = ["not_started", "in_progress", "submitted", "expired"] as const;
export const questionTypes = ["multiple_choice", "open_text"] as const;
export const reportStatuses = ["open", "resolved"] as const;

export type ExamStatus = (typeof examStatuses)[number];
export type SessionStatus = (typeof sessionStatuses)[number];
export type QuestionType = (typeof questionTypes)[number];
export type ReportStatus = (typeof reportStatuses)[number];
