import { useEffect, useState } from "react";
import { Award, FileSpreadsheet, Flag, LayoutDashboard, LogOut, RefreshCw, ShieldAlert, WifiOff } from "lucide-react";
import { desktopApi, type QuestionOption, type QuestionType, type ScoreSummary } from "@coreexam/shared";
import {
  AppShell,
  Badge,
  Button,
  Field,
  LoginCard,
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

interface AssignedExam {
  sessionId: string | null;
  sessionStatus: string | null;
  earnedPoints: number | null;
  passed: boolean | null;
  examId: string;
  title: string;
  description: string;
  status: string;
  durationMinutes: number;
  maxPoints: number;
  showResultsImmediately: boolean;
  kioskMode: boolean;
}

interface CandidateProfile {
  id: string;
  fullName: string;
  email: string;
}

interface RunnerQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  points: number;
  options?: QuestionOption[];
}

const emptyScores = [
  { label: "1", shortLabel: "1", value: 0, displayValue: "0%" },
  { label: "2", shortLabel: "2", value: 0, displayValue: "0%" },
  { label: "3", shortLabel: "3", value: 0, displayValue: "0%" },
  { label: "4", shortLabel: "4", value: 0, displayValue: "0%" },
  { label: "5", shortLabel: "5", value: 0, displayValue: "0%" },
];

function formatTimer(seconds: number) {
  const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
  const secs = (seconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

export function App() {
  const [screen, setScreen] = useState<Screen>("login");
  const [online, setOnline] = useState(() => (typeof navigator !== "undefined" ? navigator.onLine : true));
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [candidate, setCandidate] = useState<CandidateProfile | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [exams, setExams] = useState<AssignedExam[]>([]);
  const [activeExam, setActiveExam] = useState<AssignedExam | null>(null);
  const [questions, setQuestions] = useState<RunnerQuestion[]>([]);
  const [draft, setDraft] = useState<LocalExamDraft | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportSent, setReportSent] = useState(false);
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
    if (screen !== "runner") return;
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
  }, [screen]);

  useEffect(() => {
    if (screen !== "runner" || !online || !draft || !accessToken || draft.syncVersion <= draft.lastSyncedVersion) return;
    const handle = window.setTimeout(async () => {
      try {
        await request(desktopApi.sync(draft.sessionId), {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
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
  }, [screen, online, draft, accessToken]);

  async function fetchExams(token: string) {
    setRefreshing(true);
    try {
      const list = await request<{ exams: AssignedExam[] }>(desktopApi.exams, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setExams(list.exams);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleLogin(email: string, accessCode: string) {
    if (!email.trim() || !accessCode.trim()) return;
    setLoginError(null);
    setSubmitting(true);
    try {
      const auth = await request<{ accessToken: string; candidate?: CandidateProfile }>(desktopApi.login, {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password: accessCode }),
      });
      setAccessToken(auth.accessToken);
      setCandidate(auth.candidate ?? { id: "", fullName: email.trim(), email: email.trim() });
      await fetchExams(auth.accessToken);
      setScreen("dashboard");
    } catch {
      setLoginError("Invalid credentials or server unreachable");
    } finally {
      setSubmitting(false);
    }
  }

  async function startExam(exam: AssignedExam) {
    if (!accessToken) return;
    const pkg = await request<{
      sessionId: string;
      questions: RunnerQuestion[];
      exam: { durationMinutes: number };
    }>(desktopApi.download(exam.examId), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    setActiveExam(exam);
    setQuestions(pkg.questions);
    setDraft(loadDraft(pkg.sessionId, exam.examId));
    setSecondsLeft(pkg.exam.durationMinutes * 60);
    setCurrentIndex(0);
    setFocusWarning(false);
    setScreen("runner");
  }

  function updateAnswer(questionId: string, value: string) {
    if (!draft) return;
    setDraft(saveLocalAnswer(draft, questionId, value));
  }

  async function submitExam() {
    if (!activeExam || !draft) return;
    if (!online || !accessToken) {
      setDraft(markPendingSubmit(draft));
      setResult(null);
      setScreen("result");
      return;
    }
    try {
      const res = await request<{ result: ScoreSummary | null }>(desktopApi.submit(draft.sessionId), {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ syncVersion: draft.syncVersion + 1, answers: toAnswerList(draft) }),
      });
      setResult(res.result);
      await fetchExams(accessToken).catch(() => {});
    } catch {
      setDraft(markPendingSubmit(draft));
      setResult(null);
    }
    setScreen("result");
  }

  if (screen === "login") {
    return (
      <LoginCard
        logoSrc="/narinci-logo.png"
        brandTitle="Coorexam"
        headline="Candidate Portal"
        description="Take assigned exams with offline-first local saving and automatic sync."
        emailLabel="Email"
        emailPlaceholder="candidate@company.com"
        passwordLabel="Password"
        passwordPlaceholder="Enter your password"
        submitting={submitting}
        error={loginError}
        statusBadge={!online ? <Badge tone="warn">Offline</Badge> : undefined}
        onSubmit={handleLogin}
      />
    );
  }

  if (screen === "dashboard" || screen === "exams") {
    const completed = exams.filter((e) => e.sessionStatus === "submitted" || e.sessionStatus === "expired");
    const passedCount = completed.filter((e) => e.passed).length;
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
        user={candidate}
        topRight={
          !online ? (
            <Badge tone="warn">
              <WifiOff className="h-3.5 w-3.5" />
              Offline — Saved locally
            </Badge>
          ) : undefined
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
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-ink-muted"
            onClick={() => {
              setAccessToken(null);
              setCandidate(null);
              setExams([]);
              setScreen("login");
            }}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        }
      >
        <div key={screen} className="page-transition space-y-6">
          {screen === "dashboard" ? (
            <>
              <PageHeader
                title="Dashboard"
                actions={<Button variant="primary" onClick={() => setScreen("exams")}>Exams</Button>}
              />

              <StatStrip
                items={[
                  { label: "Assigned", value: exams.length },
                  { label: "Completed", value: completed.length },
                  { label: "Passed", value: passedCount },
                  { label: "Live", value: exams.filter((e) => e.status === "live").length },
                ]}
              />

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <LollipopChart
                    title="Score History"
                    subtitle="Recent exams"
                    headline={completed.length > 0 ? `${Math.round((passedCount / completed.length) * 100)}%` : "0%"}
                    headlineNote="Pass rate"
                    icon={<Award className="h-5 w-5" />}
                    points={emptyScores}
                  />
                </div>
                <div className="lg:col-span-5">
                  <SegmentedProgress
                    title="Progress"
                    segments={[
                      { label: "Assigned", value: exams.length, bars: 6, tone: "muted" },
                      { label: "Completed", value: completed.length, bars: 4, tone: "accent" },
                      { label: "Passed", value: passedCount, bars: 4, tone: "dark" },
                    ]}
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <PageHeader
                title="Exams"
                actions={
                  accessToken ? (
                    <Button variant="secondary" size="sm" disabled={refreshing} onClick={() => fetchExams(accessToken)}>
                      <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                      Refresh
                    </Button>
                  ) : undefined
                }
              />

              {exams.length === 0 ? (
                <Panel className="py-12 text-center text-sm font-medium text-ink-muted">
                  No exams assigned yet.
                </Panel>
              ) : (
                <div className="space-y-3">
                  {exams.map((exam) => {
                    const alreadySubmitted = exam.sessionStatus === "submitted" || exam.sessionStatus === "expired";
                    return (
                      <Panel key={exam.examId} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-bold tracking-tight text-ink">{exam.title}</h2>
                            <Badge tone={exam.status === "live" ? "live" : "neutral"}>{exam.status}</Badge>
                            {alreadySubmitted ? <Badge tone="dark">Completed</Badge> : null}
                          </div>
                          <div className="font-mono text-xs font-medium text-ink-muted">
                            {exam.durationMinutes} min / {exam.maxPoints} pts
                          </div>
                        </div>
                        <Button
                          variant="primary"
                          disabled={exam.status !== "live" || alreadySubmitted}
                          onClick={() => startExam(exam)}
                        >
                          {alreadySubmitted ? "Submitted" : "Start exam"}
                        </Button>
                      </Panel>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </AppShell>
    );
  }

  if (screen === "runner" && activeExam && draft && questions.length > 0) {
    const question = questions[currentIndex];
    const currentValue = draft.answers[question.id];
    return (
      <div key="runner" className="page-transition flex min-h-screen flex-col bg-canvas">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-base font-bold tracking-tight text-ink">{activeExam.title}</span>
            {!online ? <Badge tone="warn">Offline — Saved locally</Badge> : null}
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
              Report question
            </Button>
            <Button variant="primary" size="sm" onClick={submitExam}>Submit</Button>
          </div>
        </header>

        {focusWarning ? (
          <div className="flex items-center justify-between bg-status-danger px-6 py-2.5 text-xs font-bold text-white">
            <span>Window switch detected and logged.</span>
            <button type="button" onClick={() => setFocusWarning(false)} className="underline cursor-pointer">
              Dismiss
            </button>
          </div>
        ) : null}

        {reportSent ? (
          <div className="flex items-center justify-between bg-status-live-bg px-6 py-2 text-xs font-bold text-status-live">
            <span>Question reported to administrators.</span>
            <button type="button" onClick={() => setReportSent(false)} className="underline cursor-pointer">
              Dismiss
            </button>
          </div>
        ) : null}

        <div className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:flex-row">
          <main className="min-w-0 flex-1">
            <Panel className="mx-auto max-w-3xl space-y-6">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="font-mono text-xs font-bold text-ink-muted">
                  Question {currentIndex + 1} of {questions.length}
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
                  placeholder="Write your answer..."
                  value={typeof currentValue === "string" ? currentValue : ""}
                  onChange={(e) => updateAnswer(question.id, e.target.value)}
                />
              )}

              <div className="flex items-center justify-between pt-4">
                <Button variant="secondary" disabled={currentIndex === 0} onClick={() => setCurrentIndex((i) => i - 1)}>
                  Previous
                </Button>
                <Button variant="dark" disabled={currentIndex === questions.length - 1} onClick={() => setCurrentIndex((i) => i + 1)}>
                  Next
                </Button>
              </div>
            </Panel>
          </main>

          <aside className="w-full shrink-0 lg:w-64">
            <Panel className="space-y-3">
              <div className="text-xs font-bold text-ink-muted">Questions</div>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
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

        <Modal open={reportOpen} title="Report question" onClose={() => setReportOpen(false)}>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {["Typo / unclear wording", "Wrong or missing options", "Image or diagram issue"].map((preset) => (
                <Button
                  key={preset}
                  size="sm"
                  variant={reportReason === preset ? "dark" : "secondary"}
                  onClick={() => setReportReason(preset)}
                >
                  {preset}
                </Button>
              ))}
            </div>
            <Field label="Describe the issue">
              <Textarea
                placeholder="Explain what is wrong with this question..."
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setReportOpen(false)}>Cancel</Button>
              <Button
                variant="primary"
                disabled={!reportReason.trim()}
                onClick={async () => {
                  if (accessToken && reportReason.trim()) {
                    await request(desktopApi.report, {
                      method: "POST",
                      headers: { Authorization: `Bearer ${accessToken}` },
                      body: JSON.stringify({ examId: activeExam.examId, questionId: question.id, reason: reportReason.trim() }),
                    }).catch(() => {});
                  }
                  setReportReason("");
                  setReportOpen(false);
                  setReportSent(true);
                }}
              >
                Submit report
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
          <Badge tone={online ? "live" : "warn"}>{online ? "Submitted" : "Queued offline"}</Badge>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Exam submitted</h1>
        </div>
        {result ? (
          <div className="grid grid-cols-2 gap-3 border-y border-border py-4">
            <div>
              <div className="text-xs font-bold text-ink-muted">Auto score</div>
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
