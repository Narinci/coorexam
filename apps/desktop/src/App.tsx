import { useEffect, useState, type FormEvent } from "react";
import { Award, FileSpreadsheet, Flag, LayoutDashboard, LogOut, ShieldAlert, Wifi, WifiOff } from "lucide-react";
import { desktopApi, scoreSubmission, type QuestionOption, type QuestionType, type ScoreSummary } from "@coreexam/shared";
import {
  AppShell,
  Badge,
  BrandMark,
  Button,
  Field,
  Input,
  LollipopChart,
  Modal,
  PageHeader,
  Panel,
  SegmentedProgress,
  StatStrip,
  Textarea,
} from "@coreexam/ui";
import {
  loadDraft,
  markPendingSubmit,
  markSynced,
  recordFocusViolation,
  saveLocalAnswer,
  toAnswerList,
  type LocalExamDraft,
} from "./lib/offline-store";
import { request } from "./lib/api";

type Screen = "login" | "dashboard" | "exams" | "runner" | "result";

interface ExamCard {
  id: string;
  sessionId: string;
  title: string;
  status: "Live" | "Upcoming" | "Completed";
  windowLabel: string;
  durationMinutes: number;
  maxPoints: number;
  passThreshold: number;
  showResultsImmediately: boolean;
  blockTabSwitch: boolean;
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
    windowLabel: "Today 14:00 - 16:00",
    durationMinutes: 60,
    maxPoints: 100,
    passThreshold: 60,
    showResultsImmediately: true,
    blockTabSwitch: true,
  },
  {
    id: "exam-security-101",
    sessionId: "sess-demo-2",
    title: "Information Security Fundamentals",
    status: "Upcoming",
    windowLabel: "Tomorrow 10:00 - 12:00",
    durationMinutes: 45,
    maxPoints: 100,
    passThreshold: 70,
    showResultsImmediately: false,
    blockTabSwitch: true,
  },
  {
    id: "exam-sql-2026",
    sessionId: "sess-demo-3",
    title: "SQL & Data Reliability Assessment",
    status: "Completed",
    windowLabel: "Dec 18 · 09:00 - 11:00",
    durationMinutes: 60,
    maxPoints: 100,
    passThreshold: 65,
    showResultsImmediately: true,
    blockTabSwitch: true,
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

const recentScores = [
  { label: "Exam 1", shortLabel: "1", value: 74, displayValue: "74%" },
  { label: "Exam 2", shortLabel: "2", value: 82, displayValue: "82%" },
  { label: "Exam 3", shortLabel: "3", value: 78, displayValue: "78%" },
  { label: "Exam 4", shortLabel: "4", value: 91, displayValue: "91%" },
  { label: "Exam 5", shortLabel: "5", value: 86, displayValue: "86%" },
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
  const [focusWarning, setFocusWarning] = useState(false);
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
    if (screen !== "runner" || !activeExam?.blockTabSwitch) return;
    function onViolation() {
      setFocusWarning(true);
      setDraft((prev) => (prev ? recordFocusViolation(prev) : prev));
    }
    function onVisibilityChange() {
      if (document.hidden) onViolation();
    }
    window.addEventListener("blur", onViolation);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("blur", onViolation);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [screen, activeExam]);

  useEffect(() => {
    if (screen !== "runner" || !online || !draft || draft.syncVersion <= draft.lastSyncedVersion) return;
    const handle = window.setTimeout(async () => {
      try {
        await request(desktopApi.sync(draft.sessionId), {
          method: "POST",
          body: JSON.stringify({
            syncVersion: draft.syncVersion,
            answers: toAnswerList(draft),
            focusViolations: draft.focusViolations,
          }),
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
    setFocusWarning(false);
    setScreen("runner");
  }

  function updateAnswer(questionId: string, value: string) {
    if (!draft) return;
    setDraft(saveLocalAnswer(draft, questionId, value));
  }

  function submitExam() {
    if (!activeExam || !draft) return;
    if (!online) setDraft(markPendingSubmit(draft));
    const summary = scoreSubmission(
      { maxPoints: activeExam.maxPoints, passThreshold: activeExam.passThreshold },
      SAMPLE_QUESTIONS,
      toAnswerList(draft),
    );
    setResult(activeExam.showResultsImmediately ? summary : null);
    setScreen("result");
  }

  if (screen === "login") {
    return (
      <div key="login" className="page-transition flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="w-full max-w-md rounded-[28px] border border-border/70 bg-surface p-8 shadow-[var(--shadow-card)] space-y-6">
          <div className="flex items-center justify-between">
            <BrandMark logoSrc="/narinci-logo.png" title="Coorexam" subtitle="Candidate Desktop" />
            <Badge tone={online ? "live" : "warn"}>{online ? "Online" : "Offline"}</Badge>
          </div>
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1">
              <h1 className="text-3xl font-bold tracking-[-0.03em] text-ink">Candidate sign in</h1>
              <p className="text-sm font-medium text-ink-muted">
                Enter your email and one-time access code to open your dashboard.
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
            <Button type="submit" variant="primary" size="lg" className="w-full">Open my dashboard</Button>
          </form>
        </div>
      </div>
    );
  }

  if (screen === "dashboard" || screen === "exams") {
    const nav = [
      { href: "dashboard", label: "Dashboard", active: screen === "dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
      { href: "exams", label: "Exams", active: screen === "exams", icon: <FileSpreadsheet className="h-4 w-4" /> },
    ];

    return (
      <AppShell
        logoSrc="/narinci-logo.png"
        brandTitle="Coorexam"
        roleLabel="Candidate"
        nav={nav}
        topRight={
          <Badge tone={online ? "live" : "warn"}>
            {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {online ? "Online" : "Offline — Saved locally"}
          </Badge>
        }
        renderLink={(item, className) => (
          <button
            type="button"
            onClick={() => setScreen(item.href as "dashboard" | "exams")}
            className={`${className} w-full text-left cursor-pointer`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        )}
        footer={
          <Button variant="ghost" size="sm" className="w-full justify-start text-ink-muted" onClick={() => setScreen("login")}>
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        }
      >
        <div key={screen} className="page-transition space-y-6">
        {screen === "dashboard" ? (
          <>
            <PageHeader
              title="Candidate dashboard"
              description="Your latest exams, personal score history, and live sync status."
              actions={
                <Button variant="primary" onClick={() => setScreen("exams")}>Go to exams</Button>
              }
            />

            <StatStrip
              items={[
                { label: "Assigned exams", value: SAMPLE_EXAMS.length, detail: "1 live right now" },
                { label: "Completed", value: 1, detail: "All synced" },
                { label: "Average score", value: "82.2%", detail: "Last 5 exams" },
                { label: "Best score", value: "91%", detail: "Personal record" },
              ]}
            />

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <LollipopChart
                  title="Your Score History"
                  subtitle="Track your scores across recent assessments."
                  headline="86%"
                  headlineNote="Latest completed exam score."
                  icon={<Award className="h-5 w-5" />}
                  points={recentScores}
                />
              </div>
              <div className="space-y-6 lg:col-span-5">
                <SegmentedProgress
                  title="Exam Progress"
                  rightLabel="This quarter"
                  segments={[
                    { label: "Assigned", value: 3, bars: 10, tone: "muted" },
                    { label: "Completed", value: 1, bars: 6, tone: "accent" },
                    { label: "Passed", value: 1, bars: 6, tone: "dark" },
                  ]}
                />
                <Panel className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-ink">Next live exam</h2>
                    <Badge tone="live">Live</Badge>
                  </div>
                  <div className="text-sm font-bold text-ink">{SAMPLE_EXAMS[0].title}</div>
                  <div className="font-mono text-xs text-ink-muted">
                    {SAMPLE_EXAMS[0].windowLabel} / {SAMPLE_EXAMS[0].durationMinutes} min timer
                  </div>
                  <Button variant="dark" size="sm" onClick={() => startExam(SAMPLE_EXAMS[0])}>Start exam now</Button>
                </Panel>
              </div>
            </div>
          </>
        ) : (
          <>
            <PageHeader
              title="My exams"
              description="Every answer is saved locally first and synced automatically whenever online."
            />

            <div className="space-y-3">
              {SAMPLE_EXAMS.map((exam) => (
                <Panel key={exam.id} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold tracking-tight text-ink">{exam.title}</h2>
                      <Badge tone={exam.status === "Live" ? "live" : exam.status === "Upcoming" ? "accent" : "neutral"}>
                        {exam.status}
                      </Badge>
                      {exam.blockTabSwitch ? <Badge tone="dark">Kiosk lock</Badge> : null}
                    </div>
                    <div className="font-mono text-xs font-medium text-ink-muted">
                      Window: {exam.windowLabel} / Timer: {exam.durationMinutes} min / {exam.maxPoints} pts
                    </div>
                  </div>
                  <Button variant="primary" disabled={exam.status !== "Live"} onClick={() => startExam(exam)}>
                    {exam.status === "Live" ? "Start exam" : exam.status}
                  </Button>
                </Panel>
              ))}
            </div>
          </>
        )}
        </div>
      </AppShell>
    );
  }

  if (screen === "runner" && activeExam && draft) {
    const question = SAMPLE_QUESTIONS[currentIndex];
    const currentValue = draft.answers[question.id];
    return (
      <div key="runner" className="page-transition flex min-h-screen flex-col bg-canvas">
        <header className="flex items-center justify-between border-b border-border bg-surface px-6 py-3.5">
          <div className="flex items-center gap-3">
            <span className="text-base font-bold tracking-tight text-ink">{activeExam.title}</span>
            <Badge tone={online ? "live" : "warn"}>
              {online ? "Online — Synced" : "Offline — Saved locally"}
            </Badge>
            {draft.focusViolations > 0 ? (
              <Badge tone="danger">
                <ShieldAlert className="h-3.5 w-3.5" />
                {draft.focusViolations} focus warning
              </Badge>
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-canvas px-4 py-1.5 font-mono text-base font-bold text-ink tabular-nums">
              {formatTimer(secondsLeft)}
            </div>
            <Button variant="secondary" size="sm" onClick={() => setReportOpen(true)}>
              <Flag className="h-3.5 w-3.5" />
              Flag
            </Button>
            <Button variant="primary" size="sm" onClick={submitExam}>Submit exam</Button>
          </div>
        </header>

        {focusWarning ? (
          <div className="flex items-center justify-between bg-status-danger px-6 py-2.5 text-xs font-bold text-white">
            <span>Window switch / Alt+Tab detected. Stay inside Coorexam — this event has been logged.</span>
            <button type="button" onClick={() => setFocusWarning(false)} className="underline cursor-pointer">
              Dismiss
            </button>
          </div>
        ) : null}

        <div className="flex flex-1 gap-6 p-6">
          <main className="flex-1">
            <Panel className="mx-auto max-w-3xl space-y-6">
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
                        className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-bold transition-colors cursor-pointer ${
                          selected ? "border-accent bg-accent/8 text-ink" : "border-border bg-surface-subtle text-ink hover:border-border-strong"
                        }`}
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface font-mono text-xs uppercase text-ink-muted">
                          {opt.id}
                        </span>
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
                  variant="dark"
                  disabled={currentIndex === SAMPLE_QUESTIONS.length - 1}
                  onClick={() => setCurrentIndex((i) => i + 1)}
                >
                  Next question
                </Button>
              </div>
            </Panel>
          </main>

          <aside className="w-64 shrink-0">
            <Panel className="space-y-3">
              <div className="text-xs font-bold text-ink-muted">Question palette</div>
              <div className="grid grid-cols-5 gap-2">
                {SAMPLE_QUESTIONS.map((q, idx) => {
                  const answered = Boolean(draft.answers[q.id]);
                  const active = idx === currentIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`h-9 rounded-full border font-mono text-xs font-bold cursor-pointer ${
                        active
                          ? "border-ink bg-ink text-white"
                          : answered
                            ? "border-status-live/30 bg-status-live-bg text-status-live"
                            : "border-border bg-canvas text-ink"
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </Panel>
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
                variant="primary"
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
    <div key="result" className="page-transition flex min-h-screen items-center justify-center bg-canvas p-8">
      <Panel className="w-full max-w-md space-y-5">
        <div className="space-y-1.5">
          <Badge tone={online ? "live" : "warn"}>
            {online ? "Submitted" : "Queued offline — will sync on reconnect"}
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Exam finished</h1>
          <p className="text-sm font-medium text-ink-muted">
            {result
              ? "Your answers are safely recorded. Open-text questions will be graded by your instructor."
              : "Your answers have been submitted. Results are hidden until your organization releases them."}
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
        <Button variant="dark" className="w-full" onClick={() => setScreen("dashboard")}>Back to dashboard</Button>
      </Panel>
    </div>
  );
}
