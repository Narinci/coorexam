"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  Award,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Download,
  ExternalLink,
  FileJson,
  FilePlus2,
  FileSpreadsheet,
  FolderTree,
  Plus,
  Radio,
  ShieldAlert,
  Shuffle,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  QUESTION_IMPORT_TEMPLATE,
  parseQuestionsJson,
  resultsToCsv,
  type CategoryAnalytics,
  type PublishQuestionInput,
  type QuestionType,
} from "@coreexam/shared";
import { AppShell, Badge, Button, DataTable, Field, Input, PageHeader, Panel, Select, StatStrip, Tabs, Textarea } from "@coreexam/ui";
import { useAdminUser } from "./admin-shell";
import { CompanyCandidatesPanel } from "./company-candidates";
import { downloadJson, downloadTextFile } from "@/lib/download";

interface CompanyInfo {
  id: string;
  name: string;
  slug: string;
  accentColor: string;
}

interface CompanyExamRow {
  id: string;
  title: string;
  status: string;
  durationMinutes: number;
  maxPoints: number;
}

interface CompanyResultRow {
  sessionId: string;
  examId: string;
  examTitle: string;
  maxPoints: number;
  candidateName: string;
  email: string;
  status: string;
  earnedPoints: number | null;
  passed: boolean | null;
  focusViolations: number;
  submittedAt: string | null;
}

interface CompanyStatsSummary {
  candidateCount: number;
  examCount: number;
  submittedCount: number;
  passedCount: number;
  passRate: number;
  averageScorePct: number;
  totalViolations: number;
}

interface DraftCategory {
  id: string;
  name: string;
  questionQuota: number;
}

interface DraftQuestion extends PublishQuestionInput {
  prompt: string;
  categoryName?: string;
}

export function CompanyControlPanel({
  company,
  initialExams,
  canManageExams,
  showBackToPlatform,
}: {
  company: CompanyInfo;
  initialExams: CompanyExamRow[];
  canManageExams: boolean;
  showBackToPlatform: boolean;
}) {
  const [section, setSection] = useState("exams");
  const [exams, setExams] = useState<CompanyExamRow[]>(initialExams);
  const [results, setResults] = useState<CompanyResultRow[]>([]);
  const [categoryStats, setCategoryStats] = useState<CategoryAnalytics[]>([]);
  const [stats, setStats] = useState<CompanyStatsSummary>({
    candidateCount: 0,
    examCount: initialExams.length,
    submittedCount: 0,
    passedCount: 0,
    passRate: 0,
    averageScorePct: 0,
    totalViolations: 0,
  });
  const adminUser = useAdminUser();
  const currentUser = adminUser ? { fullName: adminUser.fullName, email: adminUser.email } : null;

  const questionFileRef = useRef<HTMLInputElement>(null);
  const [builderTab, setBuilderTab] = useState("questions");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [publishNow, setPublishNow] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [examDate, setExamDate] = useState("");
  const [windowStart, setWindowStart] = useState("14:00");
  const [windowEnd, setWindowEnd] = useState("16:00");
  const [durationDays, setDurationDays] = useState(0);
  const [durationHours, setDurationHours] = useState(1);
  const [durationMinutes, setDurationMinutes] = useState(0);
  const [kioskMode, setKioskMode] = useState(true);
  const [blockTabSwitch, setBlockTabSwitch] = useState(true);
  const [maxViolations, setMaxViolations] = useState(3);
  const [maxPoints, setMaxPoints] = useState(100);
  const [passThreshold, setPassThreshold] = useState(60);
  const [randomizeQuestions, setRandomizeQuestions] = useState(true);
  const [randomizeOptions, setRandomizeOptions] = useState(true);
  const [showResultsImmediately, setShowResultsImmediately] = useState(false);

  const [categories, setCategories] = useState<DraftCategory[]>([]);
  const [catName, setCatName] = useState("");
  const [catQuota, setCatQuota] = useState(10);
  const [questions, setQuestions] = useState<DraftQuestion[]>([]);
  const [qType, setQType] = useState<QuestionType>("multiple_choice");
  const [qCategoryId, setQCategoryId] = useState("");
  const [qPrompt, setQPrompt] = useState("");
  const [qPoints, setQPoints] = useState(10);
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctOpt, setCorrectOpt] = useState("a");
  const [statusMsg, setStatusMsg] = useState<{ tone: "live" | "danger"; text: string } | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/company-overview?companySlug=${encodeURIComponent(company.slug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            stats?: CompanyStatsSummary;
            results?: CompanyResultRow[];
            categoryStats?: CategoryAnalytics[];
          } | null,
        ) => {
          if (!active || !data) return;
          if (data.stats) setStats(data.stats);
          if (Array.isArray(data.results)) setResults(data.results);
          if (Array.isArray(data.categoryStats)) setCategoryStats(data.categoryStats);
        },
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [company.slug]);

  const totalDurationMinutes = durationDays * 1440 + durationHours * 60 + durationMinutes;
  const assignedPoints = questions.reduce((s, q) => s + q.points, 0);

  function addCategory() {
    if (!catName.trim()) return;
    const created: DraftCategory = { id: crypto.randomUUID(), name: catName.trim(), questionQuota: catQuota };
    setCategories((prev) => [...prev, created]);
    if (!qCategoryId) setQCategoryId(created.id);
    setCatName("");
  }

  function addQuestion() {
    if (!qPrompt.trim()) return;
    const options =
      qType === "multiple_choice"
        ? [
            { id: "a", text: optA.trim() },
            { id: "b", text: optB.trim() },
            { id: "c", text: optC.trim() },
            { id: "d", text: optD.trim() },
          ].filter((o) => o.text.length > 0)
        : undefined;
    const category = categories.find((c) => c.id === qCategoryId);
    setQuestions((prev) => [
      ...prev,
      {
        id: `q${prev.length + 1}`,
        type: qType,
        categoryId: category?.id ?? null,
        categoryName: category?.name,
        prompt: qPrompt.trim(),
        points: qPoints,
        options,
        correctOptionIds: qType === "multiple_choice" ? [correctOpt] : undefined,
      },
    ]);
    setQPrompt("");
    setOptA("");
    setOptB("");
    setOptC("");
    setOptD("");
  }

  async function handleImportQuestions(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const parsed = parseQuestionsJson(await file.text());
    event.target.value = "";
    if (!parsed.ok) {
      setImportNotice(parsed.error);
      return;
    }
    const added: DraftQuestion[] = parsed.items.map((item, idx) => ({
      id: `imp-${Date.now()}-${idx}`,
      type: item.type,
      categoryName: item.categoryName,
      prompt: item.prompt,
      points: item.points,
      options: item.options,
      correctOptionIds: item.correctOptionIds,
    }));
    setQuestions((prev) => [...prev, ...added]);
    setImportNotice(`Imported ${added.length} questions.`);
  }

  async function handleSaveExam(event: FormEvent) {
    event.preventDefault();
    setStatusMsg(null);
    if (!title.trim()) {
      setStatusMsg({ tone: "danger", text: "Enter an exam title." });
      return;
    }
    if (publishNow && questions.length === 0) {
      setStatusMsg({ tone: "danger", text: "Add at least one question before publishing live, or uncheck Publish immediately." });
      return;
    }
    setSaving(true);
    try {
      const startsAt = examDate && windowStart ? new Date(`${examDate}T${windowStart}:00Z`).toISOString() : null;
      const endsAt = examDate && windowEnd ? new Date(`${examDate}T${windowEnd}:00Z`).toISOString() : null;
      const effectiveMaxPoints = assignedPoints > 0 ? assignedPoints : maxPoints;

      const res = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: publishNow ? "live" : "draft",
          exam: {
            companyId: company.id,
            title: title.trim(),
            description,
            durationMinutes: Math.max(1, totalDurationMinutes),
            maxPoints: effectiveMaxPoints,
            passThreshold: Math.min(passThreshold, effectiveMaxPoints),
            startsAt,
            endsAt,
            randomizeQuestions,
            randomizeOptions,
            showResultsImmediately,
            kioskMode,
            blockTabSwitch,
            maxViolations,
          },
          categories: categories.map(({ name, questionQuota }) => ({ name, questionQuota })),
          questions: questions.map(({ type, prompt, points, categoryName, options, correctOptionIds }) => ({
            type,
            prompt,
            points,
            categoryName,
            options: options ?? [],
            correctOptionIds: correctOptionIds ?? [],
          })),
        }),
      });
      const data = (await res.json()) as { exam?: CompanyExamRow; error?: string };
      if (!res.ok || !data.exam) {
        setStatusMsg({ tone: "danger", text: data.error ?? "Failed to create exam" });
        return;
      }
      setExams((prev) => [data.exam!, ...prev]);
      setTitle("");
      setDescription("");
      setQuestions([]);
      setCategories([]);
      setStatusMsg({
        tone: "live",
        text: data.exam.status === "live" ? "Exam created and published live." : "Exam saved as draft.",
      });
      setSection("exams");
    } finally {
      setSaving(false);
    }
  }

  async function toggleExamStatus(exam: CompanyExamRow) {
    const nextStatus = exam.status === "live" ? "closed" : "live";
    setTogglingId(exam.id);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/exams/${exam.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as { exam?: CompanyExamRow; error?: string };
      if (!res.ok || !data.exam) {
        setStatusMsg({ tone: "danger", text: data.error ?? "Failed to update status" });
        return;
      }
      setExams((prev) => prev.map((item) => (item.id === exam.id ? data.exam! : item)));
      setStatusMsg({
        tone: "live",
        text: nextStatus === "live" ? `${exam.title} is now live for candidates.` : `${exam.title} closed.`,
      });
    } finally {
      setTogglingId(null);
    }
  }

  const nav = [
    { href: "exams", label: "Exams", active: section === "exams", icon: <FileSpreadsheet className="h-4 w-4" /> },
    ...(canManageExams
      ? [{ href: "create", label: "Create exam", active: section === "create", icon: <FilePlus2 className="h-4 w-4" /> }]
      : []),
    { href: "candidates", label: "Candidates", active: section === "candidates", icon: <Users className="h-4 w-4" /> },
    { href: "results", label: "Results", active: section === "results", icon: <Award className="h-4 w-4" /> },
    { href: "stats", label: "Statistics", active: section === "stats", icon: <BarChart3 className="h-4 w-4" /> },
  ];

  return (
    <AppShell
      logoSrc="/narinci-logo.png"
      brandTitle={company.name}
      roleLabel="Company workspace"
      accentColor={company.accentColor}
      nav={nav}
      user={currentUser}
      topRight={
        <Link href={`/login/${company.slug}`}>
          <Button variant="secondary" size="sm">
            <ExternalLink className="h-3.5 w-3.5" />
            Login page
          </Button>
        </Link>
      }
      renderLink={(item, className) => (
        <button
          type="button"
          onClick={() => setSection(item.href)}
          className={`${className} w-full text-left cursor-pointer`}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      )}
      footer={
        showBackToPlatform ? (
          <Link href="/admin/super">
            <Button variant="ghost" size="sm" className="w-full justify-start text-ink-muted">
              <ArrowLeft className="h-4 w-4" />
              Back to companies
            </Button>
          </Link>
        ) : undefined
      }
    >
      <div key={section} className="page-transition space-y-6">
        <PageHeader
          title={
            section === "exams"
              ? `${company.name} exams`
              : section === "create"
                ? `Create exam`
                : section === "candidates"
                  ? "Candidates"
                  : section === "results"
                    ? "Results"
                    : "Statistics"
          }
          actions={
            section === "exams" && canManageExams ? (
              <Button variant="primary" onClick={() => setSection("create")}>
                <FilePlus2 className="h-4 w-4" />
                Create exam
              </Button>
            ) : undefined
          }
        />

        {section === "exams" ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-border/80 bg-surface px-5 py-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: company.accentColor }} />
              <span className="font-bold text-ink">{exams.length} exams</span>
            </div>
            <div className="h-3.5 w-px bg-border" />
            <div className="flex items-center gap-1.5">
              <span className="text-ink-muted">Live</span>
              <span className="font-mono font-bold text-status-live">
                {exams.filter((e) => e.status === "live").length}
              </span>
            </div>
            <div className="h-3.5 w-px bg-border" />
            <div className="flex items-center gap-1.5">
              <span className="text-ink-muted">Drafts</span>
              <span className="font-mono font-bold text-ink">
                {exams.filter((e) => e.status === "draft").length}
              </span>
            </div>
            <div className="h-3.5 w-px bg-border" />
            <div className="flex items-center gap-1.5">
              <span className="text-ink-muted">Submitted</span>
              <span className="font-mono font-bold text-ink">{stats.submittedCount}</span>
            </div>
          </div>
        ) : null}

        {statusMsg ? (
          <div
            className={`rounded-2xl border px-4 py-3 text-sm font-bold ${
              statusMsg.tone === "danger"
                ? "border-status-danger/30 bg-status-danger-bg text-status-danger"
                : "border-status-live/30 bg-status-live-bg text-status-live"
            }`}
          >
            {statusMsg.text}
          </div>
        ) : null}

        {section === "exams" ? (
          <DataTable
            headers={["Exam", "Duration", "Max points", "Status", ""]}
            empty={`No exams created for ${company.name} yet.`}
            rows={exams.map((exam) => [
              exam.title,
              <span key={`${exam.id}-d`} className="font-mono text-xs">{exam.durationMinutes} min</span>,
              <span key={`${exam.id}-p`} className="font-mono text-xs">{exam.maxPoints} pts</span>,
              <Badge key={`${exam.id}-s`} tone={exam.status === "live" ? "live" : "neutral"}>{exam.status}</Badge>,
              <div key={`${exam.id}-actions`} className="flex items-center justify-end gap-2">
                {canManageExams ? (
                  <Button
                    size="sm"
                    variant={exam.status === "live" ? "secondary" : "primary"}
                    disabled={togglingId === exam.id}
                    onClick={() => toggleExamStatus(exam)}
                  >
                    <Radio className="h-3.5 w-3.5" />
                    {exam.status === "live" ? "Close" : "Go live"}
                  </Button>
                ) : null}
                <Link href={`/admin/exams/${exam.id}`}>
                  <Button size="sm" variant="dark">Open</Button>
                </Link>
              </div>,
            ])}
          />
        ) : null}

          {section === "create" && canManageExams ? (
            <form onSubmit={handleSaveExam} className="page-transition space-y-6">
              <Panel className="space-y-4">
                <div className="grid gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-7">
                    <Field label="Exam title">
                      <Input required placeholder="e.g. Electrical Safety Certification" value={title} onChange={(e) => setTitle(e.target.value)} />
                    </Field>
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-3 lg:col-span-5">
                    <label className="flex h-11 items-center gap-2.5 rounded-full border border-border bg-surface-subtle px-4 text-xs font-bold text-ink cursor-pointer">
                      <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} />
                      Publish immediately (Live)
                    </label>
                    <Button type="submit" variant="primary" disabled={saving}>
                      <CheckCircle2 className="h-4 w-4" />
                      {saving ? "Saving..." : "Save exam"}
                    </Button>
                  </div>
                </div>
              </Panel>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Tabs
                  active={builderTab}
                  onChange={setBuilderTab}
                  items={[
                    { id: "questions", label: "Questions", count: questions.length },
                    { id: "grading", label: "Points & Grading" },
                    { id: "settings", label: "Settings & Anti-Cheat" },
                  ]}
                />
              </div>

              {builderTab === "questions" ? (
                <div className="space-y-6">
                  <Panel className="space-y-4">
                    <div className="flex items-center gap-2">
                      <FolderTree className="h-5 w-5 text-accent" />
                      <h2 className="text-lg font-bold tracking-tight text-ink">Question categories</h2>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-6">
                        <Field label="Category name">
                          <Input placeholder="e.g. Electric, Security of Electric" value={catName} onChange={(e) => setCatName(e.target.value)} />
                        </Field>
                      </div>
                      <div className="sm:col-span-3">
                        <Field label="Questions per exam">
                          <Input type="number" min={1} value={catQuota} onChange={(e) => setCatQuota(Number(e.target.value))} />
                        </Field>
                      </div>
                      <div className="flex items-end sm:col-span-3">
                        <Button variant="dark" className="w-full" onClick={addCategory}>
                          <Plus className="h-4 w-4" />
                          Add category
                        </Button>
                      </div>
                    </div>
                    {categories.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {categories.map((cat) => (
                          <div key={cat.id} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-subtle px-3.5 py-1.5 text-xs font-bold text-ink">
                            <span>{cat.name}</span>
                            <span className="font-mono text-ink-muted">{cat.questionQuota} q</span>
                            <button
                              type="button"
                              onClick={() => setCategories((prev) => prev.filter((c) => c.id !== cat.id))}
                              className="text-ink-muted hover:text-status-danger cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </Panel>

                  <Panel className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <h2 className="text-lg font-bold tracking-tight text-ink">Questions</h2>
                        <span className="font-mono text-xs font-bold text-ink-muted">
                          {assignedPoints} / {maxPoints} pts
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input ref={questionFileRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImportQuestions} />
                        <Button variant="secondary" size="sm" onClick={() => downloadJson("coorexam-questions-template.json", QUESTION_IMPORT_TEMPLATE)}>
                          <FileJson className="h-3.5 w-3.5" />
                          JSON template
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => questionFileRef.current?.click()}>
                          <Upload className="h-3.5 w-3.5" />
                          Import JSON
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={questions.length === 0}
                          onClick={() =>
                            downloadJson(
                              `${company.slug}-questions.json`,
                              questions.map(({ type, prompt, points, categoryName, options, correctOptionIds }) => ({
                                type,
                                prompt,
                                points,
                                categoryName,
                                options: options ?? [],
                                correctOptionIds: correctOptionIds ?? [],
                              })),
                            )
                          }
                        >
                          <Download className="h-3.5 w-3.5" />
                          Export JSON
                        </Button>
                      </div>
                    </div>

                    {importNotice ? (
                      <div className="rounded-2xl border border-border bg-surface-subtle px-4 py-2.5 text-xs font-bold text-ink">
                        {importNotice}
                      </div>
                    ) : null}

                    {questions.length > 0 ? (
                      <div className="space-y-2.5">
                        {questions.map((q, index) => (
                          <div key={q.id} className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-surface-subtle p-4">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-bold text-ink-muted">Q{index + 1}</span>
                                <Badge tone={q.type === "multiple_choice" ? "dark" : "accent"}>
                                  {q.type === "multiple_choice" ? "Options" : "Open question"}
                                </Badge>
                                {q.categoryName ? <Badge tone="neutral">{q.categoryName}</Badge> : null}
                                <span className="font-mono text-xs font-bold text-ink">{q.points} pts</span>
                              </div>
                              <div className="text-sm font-bold text-ink">{q.prompt}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setQuestions((prev) => prev.filter((item) => item.id !== q.id))}
                              className="rounded-full p-2 text-ink-muted hover:bg-surface hover:text-status-danger cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <div className="space-y-4 border-t border-border pt-4">
                      <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Question type">
                          <Select value={qType} onChange={(e) => setQType(e.target.value as QuestionType)}>
                            <option value="multiple_choice">Options (Multiple choice)</option>
                            <option value="open_text">Open question</option>
                          </Select>
                        </Field>
                        <Field label="Category">
                          <Select value={qCategoryId} onChange={(e) => setQCategoryId(e.target.value)}>
                            <option value="">Uncategorized</option>
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </Select>
                        </Field>
                        <Field label="Points">
                          <Input type="number" min={1} value={qPoints} onChange={(e) => setQPoints(Number(e.target.value))} />
                        </Field>
                      </div>
                      <Field label="Prompt">
                        <Textarea value={qPrompt} onChange={(e) => setQPrompt(e.target.value)} placeholder="Write the question..." />
                      </Field>
                      {qType === "multiple_choice" ? (
                        <div className="space-y-3">
                          <div className="grid gap-3 sm:grid-cols-2">
                            <Field label="Option A"><Input value={optA} onChange={(e) => setOptA(e.target.value)} /></Field>
                            <Field label="Option B"><Input value={optB} onChange={(e) => setOptB(e.target.value)} /></Field>
                            <Field label="Option C"><Input value={optC} onChange={(e) => setOptC(e.target.value)} /></Field>
                            <Field label="Option D"><Input value={optD} onChange={(e) => setOptD(e.target.value)} /></Field>
                          </div>
                          <Field label="Correct option">
                            <Select value={correctOpt} onChange={(e) => setCorrectOpt(e.target.value)}>
                              <option value="a">Option A</option>
                              <option value="b">Option B</option>
                              <option value="c">Option C</option>
                              <option value="d">Option D</option>
                            </Select>
                          </Field>
                        </div>
                      ) : null}
                      <Button variant="dark" onClick={addQuestion}>
                        <Plus className="h-4 w-4" />
                        Add question
                      </Button>
                    </div>
                  </Panel>
                </div>
              ) : null}

              {builderTab === "grading" ? (
                <Panel className="max-w-2xl space-y-5">
                  <div className="flex items-center gap-2">
                    <Shuffle className="h-5 w-5 text-accent" />
                    <h2 className="text-lg font-bold tracking-tight text-ink">Points, randomization & visibility</h2>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Max points"><Input type="number" min={1} value={maxPoints} onChange={(e) => setMaxPoints(Number(e.target.value))} /></Field>
                    <Field label="Pass threshold"><Input type="number" min={0} value={passThreshold} onChange={(e) => setPassThreshold(Number(e.target.value))} /></Field>
                  </div>
                  <div className="space-y-3 border-t border-border pt-4">
                    <label className="flex items-center gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5 text-sm font-bold text-ink cursor-pointer">
                      <input type="checkbox" checked={randomizeQuestions} onChange={(e) => setRandomizeQuestions(e.target.checked)} />
                      Mix question order
                    </label>
                    <label className="flex items-center gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5 text-sm font-bold text-ink cursor-pointer">
                      <input type="checkbox" checked={randomizeOptions} onChange={(e) => setRandomizeOptions(e.target.checked)} />
                      Mix answer choices
                    </label>
                    <label className="flex items-center gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5 text-sm font-bold text-ink cursor-pointer">
                      <input type="checkbox" checked={!showResultsImmediately} onChange={(e) => setShowResultsImmediately(!e.target.checked)} />
                      Hide results after finish
                    </label>
                  </div>
                </Panel>
              ) : null}

              {builderTab === "settings" ? (
                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="space-y-6 lg:col-span-7">
                    <Panel className="space-y-4">
                      <h2 className="text-lg font-bold tracking-tight text-ink">General details</h2>
                      <Field label="Description">
                        <Textarea placeholder="Candidate instructions..." value={description} onChange={(e) => setDescription(e.target.value)} />
                      </Field>
                    </Panel>
                    <Panel className="space-y-5">
                      <div className="flex items-center gap-2">
                        <CalendarClock className="h-5 w-5 text-accent" />
                        <h2 className="text-lg font-bold tracking-tight text-ink">Schedule & duration</h2>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Date"><Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} /></Field>
                        <Field label="Start time"><Input type="time" value={windowStart} onChange={(e) => setWindowStart(e.target.value)} /></Field>
                        <Field label="End time"><Input type="time" value={windowEnd} onChange={(e) => setWindowEnd(e.target.value)} /></Field>
                      </div>
                      <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
                        <Field label="Days"><Input type="number" min={0} max={7} value={durationDays} onChange={(e) => setDurationDays(Number(e.target.value))} /></Field>
                        <Field label="Hours"><Input type="number" min={0} max={23} value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} /></Field>
                        <Field label="Minutes"><Input type="number" min={0} max={59} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} /></Field>
                      </div>
                      <div className="font-mono text-xs font-bold text-ink-muted">
                        Timer: {totalDurationMinutes} min
                      </div>
                    </Panel>
                  </div>
                  <div className="lg:col-span-5">
                    <Panel className="space-y-4">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="h-5 w-5 text-accent" />
                        <h2 className="text-lg font-bold tracking-tight text-ink">Anti-cheat & kiosk</h2>
                      </div>
                      <label className="flex items-center gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5 text-sm font-bold text-ink cursor-pointer">
                        <input type="checkbox" checked={kioskMode} onChange={(e) => setKioskMode(e.target.checked)} />
                        Fullscreen desktop kiosk lock
                      </label>
                      <label className="flex items-center gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5 text-sm font-bold text-ink cursor-pointer">
                        <input type="checkbox" checked={blockTabSwitch} onChange={(e) => setBlockTabSwitch(e.target.checked)} />
                        Block Alt+Tab & window switching
                      </label>
                      <Field label="Max focus violations">
                        <Input type="number" min={1} max={20} value={maxViolations} onChange={(e) => setMaxViolations(Number(e.target.value))} />
                      </Field>
                    </Panel>
                  </div>
                </div>
              ) : null}
            </form>
          ) : null}

          {section === "candidates" ? (
            <div className="page-transition">
              <CompanyCandidatesPanel companySlug={company.slug} companyName={company.name} />
            </div>
          ) : null}

          {section === "results" ? (
            <div className="page-transition space-y-4">
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={results.length === 0}
                  onClick={() => downloadJson(`${company.slug}-results.json`, results)}
                >
                  <Download className="h-4 w-4" />
                  Export JSON
                </Button>
                <Button
                  variant="dark"
                  size="sm"
                  disabled={results.length === 0}
                  onClick={() =>
                    downloadTextFile(
                      `${company.slug}-results.csv`,
                      resultsToCsv(
                        results.map((r) => ({
                          candidateName: r.candidateName,
                          email: r.email,
                          autoPoints: r.earnedPoints ?? 0,
                          manualPoints: 0,
                          maxPoints: r.maxPoints,
                          status: r.passed ? "Passed" : "Failed",
                          submittedAt: r.submittedAt ?? "",
                        })),
                      ),
                      "text/csv",
                    )
                  }
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </Button>
              </div>
              <DataTable
                headers={["Candidate", "Email", "Exam", "Score", "Violations", "Outcome", "Submitted"]}
                empty="No submitted exams yet."
                rows={results.map((r) => [
                  r.candidateName,
                  <span key={`${r.sessionId}-e`} className="font-mono text-xs text-ink-muted">{r.email}</span>,
                  <Link key={`${r.sessionId}-ex`} href={`/admin/exams/${r.examId}`} className="font-bold text-ink hover:underline">
                    {r.examTitle}
                  </Link>,
                  <span key={`${r.sessionId}-s`} className="font-mono text-xs font-bold">
                    {r.earnedPoints ?? 0} / {r.maxPoints}
                  </span>,
                  <span key={`${r.sessionId}-v`} className="font-mono text-xs">{r.focusViolations}</span>,
                  <Badge key={`${r.sessionId}-o`} tone={r.passed ? "live" : "danger"}>
                    {r.passed ? "Passed" : "Failed"}
                  </Badge>,
                  <span key={`${r.sessionId}-t`} className="font-mono text-xs text-ink-muted">
                    {r.submittedAt ? new Date(r.submittedAt).toLocaleString() : "-"}
                  </span>,
                ])}
              />
            </div>
          ) : null}

          {section === "stats" ? (
            <div className="page-transition space-y-6">
              <StatStrip
                items={[
                  { label: "Submitted", value: stats.submittedCount },
                  { label: "Passed", value: stats.passedCount },
                  { label: "Pass rate", value: `${stats.passRate}%` },
                  { label: "Average score", value: `${stats.averageScorePct}%` },
                ]}
              />
              <DataTable
                headers={["Category", "Questions", "Attempts", "Wrong answers", "Accuracy"]}
                empty="No category analytics data yet."
                rows={categoryStats.map((c) => [
                  c.categoryName,
                  <span key={`${c.categoryId}-q`} className="font-mono text-xs">{c.questionCount}</span>,
                  <span key={`${c.categoryId}-a`} className="font-mono text-xs">{c.totalAttempts}</span>,
                  <span key={`${c.categoryId}-w`} className="font-mono text-xs">{c.wrongCount}</span>,
                  <span key={`${c.categoryId}-p`} className="font-mono text-xs font-bold">{c.accuracyPercent}%</span>,
                ])}
              />
            </div>
          ) : null}
      </div>
    </AppShell>
  );
}
