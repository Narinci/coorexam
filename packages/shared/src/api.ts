export const desktopApi = {
  login: "/api/desktop/auth/login",
  refresh: "/api/desktop/auth/refresh",
  exams: "/api/desktop/exams",
  download: (examId: string) => `/api/desktop/exams/${examId}/download`,
  sync: (sessionId: string) => `/api/desktop/sessions/${sessionId}/sync`,
  submit: (sessionId: string) => `/api/desktop/sessions/${sessionId}/submit`,
  report: "/api/desktop/reports",
};
