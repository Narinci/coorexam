"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { CalendarClock, CheckCircle2, Download, FileJson, Plus, ShieldAlert, Shuffle, Trash2, Upload } from "lucide-react";
import {
  QUESTION_IMPORT_TEMPLATE,
  parseQuestionsJson,
  validateExamForPublish,
  type PublishQuestionInput,
  type QuestionType,
} from "@coreexam/shared";
import { Badge, Button, Field, Input, PageHeader, Panel, Select, Tabs, Textarea } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";
import { COMPANIES } from "@/lib/companies";
import { downloadJson } from "@/lib/download";

interface DraftQuestion extends PublishQuestionInput {
  prompt: string;
}

export default function CreateExamPage() {
  const questionFileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState("questions");
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const [companyId, setCompanyId] = useState(COMPANIES[0]?.slug ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [examDate, setExamDate] = useState("2026-12-28");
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

  const [questions, setQuestions] = useState<DraftQuestion[]>([]);
  const [qType, setQType] = useState<QuestionType>("multiple_choice");
  const [qPrompt, setQPrompt] = useState("");
  const [qPoints, setQPoints] = useState(10);
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctOpt, setCorrectOpt] = useState("a");
  const [saved, setSaved] = useState(false);

  const totalDurationMinutes = durationDays * 1440 + durationHours * 60 + durationMinutes;
  const assignedPoints = questions.reduce((s, q) => s + q.points, 0);
  const validation = validateExamForPublish({ maxPoints }, questions, []);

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

    setQuestions((prev) => [
      ...prev,
      {
        id: `q${prev.length + 1}`,
        type: qType,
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

  function removeQuestion(id: string) {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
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
      prompt: item.prompt,
      points: item.points,
      options: item.options,
      correctOptionIds: item.correctOptionIds,
    }));
    setQuestions((prev) => [...prev, ...added]);
    setImportNotice(`Imported ${added.length} questions.`);
  }

  function handleSave(event: FormEvent) {
    event.preventDefault();
    setSaved(true);
  }

  return (
    <AdminShell section="super">
      <form onSubmit={handleSave} className="space-y-6">
        <PageHeader
          title="Create exam"
          actions={
            <>
              <Select
                aria-label="Target company"
                className="w-52 rounded-full"
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
              >
                {COMPANIES.map((c) => (
                  <option key={c.slug} value={c.slug}>For: {c.name}</option>
                ))}
              </Select>
              <Button type="submit" variant="primary" disabled={!validation.valid || !title.trim()}>
                <CheckCircle2 className="h-4 w-4" />
                Save exam
              </Button>
            </>
          }
        />

        {saved ? (
          <div className="rounded-2xl border border-status-live/30 bg-status-live-bg px-4 py-3 text-sm font-bold text-status-live">
            Saved.
          </div>
        ) : null}

        <Tabs
          active={tab}
          onChange={setTab}
          items={[
            { id: "questions", label: "Questions", count: questions.length },
            { id: "grading", label: "Points & Grading" },
            { id: "settings", label: "Settings & Anti-Cheat" },
          ]}
        >
          {tab === "questions" ? (
            <div className="page-transition space-y-6">
              <Panel className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold tracking-tight text-ink">Question bank</h2>
                    <span className="font-mono text-xs font-bold text-ink-muted">
                      {assignedPoints} / {maxPoints} pts
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={questionFileRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={handleImportQuestions}
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => downloadJson("coorexam-questions-template.json", QUESTION_IMPORT_TEMPLATE)}
                    >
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
                          `${title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "exam"}-questions.json`,
                          questions.map(({ type, prompt, points, options, correctOptionIds }) => ({
                            type,
                            prompt,
                            points,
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
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-ink-muted">Q{index + 1}</span>
                            <Badge tone={q.type === "multiple_choice" ? "dark" : "accent"}>
                              {q.type === "multiple_choice" ? "Options" : "Open question"}
                            </Badge>
                            <span className="font-mono text-xs font-bold text-ink">{q.points} pts</span>
                          </div>
                          <div className="text-sm font-bold text-ink">{q.prompt}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeQuestion(q.id)}
                          className="rounded-full p-2 text-ink-muted hover:bg-surface hover:text-status-danger cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="space-y-4 border-t border-border pt-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Question type">
                      <Select value={qType} onChange={(e) => setQType(e.target.value as QuestionType)}>
                        <option value="multiple_choice">Options (Multiple choice)</option>
                        <option value="open_text">Open question</option>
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
                        <Field label="Option A">
                          <Input value={optA} onChange={(e) => setOptA(e.target.value)} />
                        </Field>
                        <Field label="Option B">
                          <Input value={optB} onChange={(e) => setOptB(e.target.value)} />
                        </Field>
                        <Field label="Option C">
                          <Input value={optC} onChange={(e) => setOptC(e.target.value)} />
                        </Field>
                        <Field label="Option D">
                          <Input value={optD} onChange={(e) => setOptD(e.target.value)} />
                        </Field>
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

          {tab === "settings" ? (
            <div className="page-transition grid gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <Panel className="space-y-4">
                  <h2 className="text-lg font-bold tracking-tight text-ink">General details</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Company">
                      <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                        {COMPANIES.map((c) => (
                          <option key={c.slug} value={c.slug}>{c.name}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Title">
                      <Input
                        required
                        placeholder="Exam title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                      />
                    </Field>
                  </div>
                  <Field label="Description">
                    <Textarea
                      placeholder="Candidate instructions..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </Field>
                </Panel>

                <Panel className="space-y-5">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-5 w-5 text-accent" />
                    <h2 className="text-lg font-bold tracking-tight text-ink">Schedule & duration</h2>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Date">
                      <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
                    </Field>
                    <Field label="Start time">
                      <Input type="time" value={windowStart} onChange={(e) => setWindowStart(e.target.value)} />
                    </Field>
                    <Field label="End time">
                      <Input type="time" value={windowEnd} onChange={(e) => setWindowEnd(e.target.value)} />
                    </Field>
                  </div>

                  <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
                    <Field label="Days">
                      <Input type="number" min={0} max={7} value={durationDays} onChange={(e) => setDurationDays(Number(e.target.value))} />
                    </Field>
                    <Field label="Hours">
                      <Input type="number" min={0} max={23} value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} />
                    </Field>
                    <Field label="Minutes">
                      <Input type="number" min={0} max={59} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} />
                    </Field>
                  </div>
                  <div className="font-mono text-xs font-bold text-ink-muted">
                    Timer: {totalDurationMinutes} min ({durationDays}d {durationHours}h {durationMinutes}m)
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

          {tab === "grading" ? (
            <div className="page-transition max-w-2xl">
              <Panel className="space-y-5">
                <div className="flex items-center gap-2">
                  <Shuffle className="h-5 w-5 text-accent" />
                  <h2 className="text-lg font-bold tracking-tight text-ink">Points, randomization & visibility</h2>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Field label="Max points">
                    <Input type="number" min={1} value={maxPoints} onChange={(e) => setMaxPoints(Number(e.target.value))} />
                  </Field>
                  <Field label="Pass threshold">
                    <Input type="number" min={0} value={passThreshold} onChange={(e) => setPassThreshold(Number(e.target.value))} />
                  </Field>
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
            </div>
          ) : null}
        </Tabs>
      </form>
    </AdminShell>
  );
}
