import { useEffect, useState, type FormEvent } from "react";
import { Flag, LogOut, Wifi, WifiOff } from "lucide-react";
import { desktopApi, scoreSubmission, type QuestionOption, type QuestionType, type ScoreSummary } from "@coreexam/shared";
import { Badge, BrandMark, Button, Field, Input, Modal, PageHeader, Panel, Textarea } from "@coreexam/ui";
import { loadDraft, markPendingSubmit, markSynced, saveLocalAnswer, toAnswerList, type LocalExamDraft } from "./lib/offline-store";
import { request } from "./lib/api";

type Screen = "login" | "dashboard" | "runner" | "result";

interface ExamCard {
  id: string;
  sessionId: string;
  title: string;
  status: "Live" | "Upcoming" | "Completed";
  durationMinutes: number;
  maxPoints: number;
  passThreshold: number;
}

interface RunnerQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  points: number;
  options?: QuestionOption[];
  correctOptionIds?: string[];
}

const SAMPLE_EXAMS: ExamCard[] = [
  {
    id: "exam-backend-2026",
    sessionId: "sess-demo-1",
    title: "Backend Engineering Certification",
    status: "Live",
    durationMinutes: 60,
    maxPoints: 100,
    passThreshold: 60,
  },
  {
    id: "exam-security-101",
    sessionId: "sess-demo-2",
    title: "Information Security Fundamentals",
    status: "Upcoming",
    durationMinutes: 45,
    maxPoints: 100,
    passThreshold: 70,
  },
];

const SAMPLE_QUESTIONS: RunnerQuestion[] = [
  {
    id: "q1",
    type: "multiple_choice",
    prompt: "Which HTTP status code indicates an unauthenticated request?",
    points: 40,
    options: [
      { id: "a", text: "401 Unauthorized" },
      { id: "b", text: "403 Forbidden" },
      { id: "c", text: "409 Conflict" },
    ],
    correctOptionIds: ["a"],
  },
  {
    id: "q2",
    type: "open_text",
    prompt: "Explain how local-first storage with syncVersion protects candidate answers during a network outage.",
    points: 60,
  },
];

function formatTimer(seconds: number) {
  const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
  const secs = (seconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

export function App() {
  const [screen, setScreen] = useState<Screen>("login");
  const [online, setOnline] = useState(() => (typeof navigator !== "undefined" ? navigator.onLine : true));
  const [email, setEmail] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [activeExam, setActiveExam] = useState<ExamCard | null>(null);
  const [draft, setDraft] = useState<LocalExamDraft | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(3600);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [result, setResult] = useState<ScoreSummary | null>(null);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (screen !== "runner") return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen]);

  useEffect(() => {
    if (screen !== "runner" || !online || !draft || draft.syncVersion <= draft.lastSyncedVersion) return;
    const handle = window.setTimeout(async () => {
      try {
        await request(desktopApi.sync(draft.sessionId), {
          method: "POST",
          body: JSON.stringify({ syncVersion: draft.syncVersion, answers: toAnswerList(draft) }),
        });
        setDraft((prev) => (prev ? markSynced(prev, draft.syncVersion) : prev));
      } catch {
      }
    }, 2000);
    return () => window.clearTimeout(handle);
  }, [screen, online, draft]);

  function handleLogin(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !accessCode.trim()) return;
    setScreen("dashboard");
  }

  function startExam(exam: ExamCard) {
    setActiveExam(exam);
    setDraft(loadDraft(exam.sessionId, exam.id));
    setSecondsLeft(exam.durationMinutes * 60);
    setCurrentIndex(0);
    setScreen("runner");
  }

  function updateAnswer(questionId: string, value: string) {
    if (!draft) return;
    setDraft(saveLocalAnswer(draft, questionId, value));
  }

  function submitExam() {
    if (!activeExam || !draft) return;
    if (!online) {
      setDraft(markPendingSubmit(draft));
    }
    const summary = scoreSubmission(
      { maxPoints: activeExam.maxPoints, passThreshold: activeExam.passThreshold },
      SAMPLE_QUESTIONS,
      toAnswerList(draft),
    );
    setResult(summary);
    setScreen("result");
  }

  if (screen === "login") {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-surface p-8 lg:p-12">
        <BrandMark logoSrc="/narinci-logo.png" subtitle="Candidate Desktop" />
        <form onSubmit={handleLogin} className="mx-auto w-full max-w-sm space-y-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-[-0.03em] text-ink">Candidate sign in</h1>
            <p className="text-sm font-medium text-ink-muted">
              Enter your email and one-time access code to load your assigned exams.
            </p>
          </div>
          <div className="space-y-4">
            <Field label="Email">
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="candidate@company.com" />
            </Field>
            <Field label="Access code or password">
              <Input type="password" required value={accessCode} onChange={(e) => setAccessCode(e.target.value)} placeholder="ABCD-EFGH" />
            </Field>
          </div>
          <Button type="submit" size="lg" className="w-full">Open my exams</Button>
        </form>
        <div className="flex items-center justify-between text-xs font-bold text-ink-muted">
          <span>Coorexam by Narinci</span>
          <Badge tone={online ? "live" : "warn"}>{online ? "Online" : "Offline"}</Badge>
        </div>
      </div>
    );
  }

  if (screen === "dashboard") {
    return (
      <div className="min-h-screen bg-surface px-8 py-8">
        <div className="mx-auto max-w-4xl space-y-8">
          <div className="flex items-center justify-between">
            <BrandMark logoSrc="/narinci-logo.png" subtitle="Candidate Desktop" />
            <div className="flex items-center gap-3">
              <Badge tone={online ? "live" : "warn"}>
                {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                {online ? "Online" : "Offline Ã¢â‚¬â€ Saved locally"}
              </Badge>
              <Button variant="ghost" size="sm" onClick={() => setScreen("login")}>
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </div>
          </div>

          <PageHeader
            title="My exams"
            description="Answers are saved locally on your device first and synced automatically whenever online."
          />

          <div className="space-y-3">
            {SAMPLE_EXAMS.map((exam) => (
              <Panel key={exam.id} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-lg font-bold tracking-tight text-ink">{exam.title}</h2>
                    <Badge tone={exam.status === "Live" ? "live" : "neutral"}>{exam.status}</Badge>
                  </div>
                  <div className="font-mono text-xs font-medium text-ink-muted">
                    {exam.durationMinutes} min / {exam.maxPoints} pts
                  </div>
                </div>
                <Button disabled={exam.status !== "Live"} onClick={() => startExam(exam)}>
                  {exam.status === "Live" ? "Start exam" : "Not open yet"}
                </Button>
              </Panel>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (screen === "runner" && activeExam && draft) {
    const question = SAMPLE_QUESTIONS[currentIndex];
    const currentValue = draft.answers[question.id];
    return (
      <div className="flex min-h-screen flex-col bg-surface">
        <header className="flex items-center justify-between border-b border-border bg-surface-subtle px-6 py-3.5">
          <div className="flex items-center gap-4">
            <span className="text-base font-bold tracking-tight text-ink">{activeExam.title}</span>
            <Badge tone={online ? "live" : "warn"}>
              {online ? "Online Ã¢â‚¬â€ Synced" : "Offline Ã¢â‚¬â€ Saved locally"}
            </Badge>
          </div>
          <div className="flex items-center gap-4">
            <div className="font-mono text-lg font-bold text-ink tabular-nums">{formatTimer(secondsLeft)}</div>
            <Button variant="secondary" size="sm" onClick={() => setReportOpen(true)}>
              <Flag className="h-3.5 w-3.5" />
              Flag question
            </Button>
            <Button size="sm" onClick={submitExam}>Submit exam</Button>
          </div>
        </header>

        <div className="flex flex-1">
          <main className="flex-1 px-8 py-8">
            <div className="mx-auto max-w-3xl space-y-6">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="font-mono text-xs font-bold text-ink-muted">
                  Question {currentIndex + 1} of {SAMPLE_QUESTIONS.length}
                </span>
                <span className="font-mono text-xs font-bold text-ink">{question.points} pts</span>
              </div>

              <h1 className="text-2xl font-bold leading-snug tracking-tight text-ink">{question.prompt}</h1>

              {question.type === "multiple_choice" && question.options ? (
                <div className="space-y-2.5">
                  {question.options.map((opt) => {
                    const selected = currentValue === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateAnswer(question.id, opt.id)}
                        className={`flex w-full items-center gap-3 rounded-[var(--radius-md)] border px-4 py-3.5 text-left text-sm font-bold transition-colors cursor-pointer ${
                          selected ? "border-accent bg-accent/5 text-ink" : "border-border-strong bg-surface text-ink hover:bg-surface-subtle"
                        }`}
                      >
                        <span className="font-mono text-xs uppercase text-ink-muted">{opt.id}</span>
                        <span>{opt.text}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <Textarea
                  className="min-h-48"
                  placeholder="Write your answer here..."
                  value={typeof currentValue === "string" ? currentValue : ""}
                  onChange={(e) => updateAnswer(question.id, e.target.value)}
                />
              )}

              <div className="flex items-center justify-between pt-4">
                <Button variant="secondary" disabled={currentIndex === 0} onClick={() => setCurrentIndex((i) => i - 1)}>
                  Previous
                </Button>
                <Button
                  disabled={currentIndex === SAMPLE_QUESTIONS.length - 1}
                  onClick={() => setCurrentIndex((i) => i + 1)}
                >
                  Next question
                </Button>
              </div>
            </div>
          </main>

          <aside className="w-64 border-l border-border bg-surface-subtle p-5">
            <div className="text-xs font-bold text-ink-muted">Question palette</div>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {SAMPLE_QUESTIONS.map((q, idx) => {
                const answered = Boolean(draft.answers[q.id]);
                const active = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-9 rounded-[var(--radius-sm)] border font-mono text-xs font-bold cursor-pointer ${
                      active
                        ? "border-accent bg-accent text-accent-ink"
                        : answered
                          ? "border-status-live/30 bg-status-live-bg text-status-live"
                          : "border-border-strong bg-surface text-ink"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>

        <Modal open={reportOpen} title="Flag question issue" onClose={() => setReportOpen(false)}>
          <div className="space-y-4">
            <Field label="Describe the problem">
              <Textarea
                placeholder="Typo, missing diagram, or unclear wording..."
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setReportOpen(false)}>Cancel</Button>
              <Button
                onClick={() => {
                  setReportReason("");
                  setReportOpen(false);
                }}
              >
                Send report
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface p-8">
      <Panel className="w-full max-w-md space-y-5">
        <div className="space-y-1">
          <Badge tone={online ? "live" : "warn"}>
            {online ? "Submitted" : "Queued offline Ã¢â‚¬â€ will sync on reconnect"}
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Exam finished</h1>
          <p className="text-sm font-medium text-ink-muted">
            Your answers are safely recorded. Open-text questions will be graded by your instructor.
          </p>
        </div>
        {result ? (
          <div className="grid grid-cols-2 gap-3 border-y border-border py-4">
            <div>
              <div className="text-xs font-bold text-ink-muted">Auto-graded score</div>
              <div className="font-mono text-2xl font-bold text-ink">
                {result.earnedPoints} / {result.maxPoints}
              </div>
            </div>
            <div>
              <div className="text-xs font-bold text-ink-muted">Pending manual</div>
              <div className="font-mono text-2xl font-bold text-ink">{result.pendingManualPoints} pts</div>
            </div>
          </div>
        ) : null}
        <Button className="w-full" onClick={() => setScreen("dashboard")}>Back to my exams</Button>
      </Panel>
    </div>
  );
}
