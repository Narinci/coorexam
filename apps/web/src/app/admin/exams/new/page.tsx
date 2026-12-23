"use client";

import { useState, type FormEvent } from "react";
import { CalendarClock, CheckCircle2, Plus, ShieldAlert, Shuffle, Trash2 } from "lucide-react";
import { validateExamForPublish, type PublishQuestionInput, type QuestionType } from "@coreexam/shared";
import { Badge, Button, Field, Input, PageHeader, Panel, Select, Textarea } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface DraftQuestion extends PublishQuestionInput {
  prompt: string;
}

export default function CreateExamPage() {
  const [companyId, setCompanyId] = useState("narinci-academy");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [examDate, setExamDate] = useState("2026-12-28");
  const [windowStart, setWindowStart] = useState("14:00");
  const [windowEnd, setWindowEnd] = useState("16:00");
  const [durationDays, setDurationDays] = useState(0);
  const [durationHours, setDurationHours] = useState(1);
  const [durationMinutes, setDurationMinutes] = useState(0);

  const [maxPoints, setMaxPoints] = useState(100);
  const [passThreshold, setPassThreshold] = useState(60);
  const [randomizeQuestions, setRandomizeQuestions] = useState(true);
  const [randomizeOptions, setRandomizeOptions] = useState(true);
  const [showResultsImmediately, setShowResultsImmediately] = useState(false);
  const [kioskMode, setKioskMode] = useState(true);
  const [blockTabSwitch, setBlockTabSwitch] = useState(true);
  const [maxViolations, setMaxViolations] = useState(3);

  const [questions, setQuestions] = useState<DraftQuestion[]>([
    {
      id: "q1",
      type: "multiple_choice",
      prompt: "Which isolation level prevents dirty reads in PostgreSQL?",
      points: 40,
      options: [
        { id: "a", text: "Read Committed" },
        { id: "b", text: "Read Uncommitted" },
        { id: "c", text: "Repeatable Read" },
      ],
      correctOptionIds: ["a"],
    },
    {
      id: "q2",
      type: "open_text",
      prompt: "Describe how offline answer queuing guarantees zero progress loss during a network drop.",
      points: 60,
    },
  ]);

  const [qType, setQType] = useState<QuestionType>("multiple_choice");
  const [qPrompt, setQPrompt] = useState("");
  const [qPoints, setQPoints] = useState(20);
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctOpt, setCorrectOpt] = useState("a");
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const totalDurationMinutes = durationDays * 1440 + durationHours * 60 + durationMinutes;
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

  function handleSave(event: FormEvent) {
    event.preventDefault();
    setSavedBanner(
      `Exam "${title || "Untitled Exam"}" configured (${totalDurationMinutes} min limit inside ${examDate} ${windowStart} - ${windowEnd}).`,
    );
  }

  return (
    <AdminShell section="super">
      <form onSubmit={handleSave} className="space-y-6">
        <PageHeader
          title="Create detailed exam"
          description="Available only to Super Admin and System Admin. Configure exact scheduling windows, independent duration, randomization, and anti-cheat rules."
          actions={
            <>
              <Badge tone={validation.valid ? "live" : "warn"}>
                {validation.valid ? "Points balanced" : `${validation.errors.length} validation issue`}
              </Badge>
              <Button type="submit" variant="primary" disabled={!validation.valid}>
                <CheckCircle2 className="h-4 w-4" />
                Save & publish exam
              </Button>
            </>
          }
        />

        {savedBanner ? (
          <div className="rounded-2xl border border-status-live/30 bg-status-live-bg px-4 py-3 text-sm font-bold text-status-live">
            {savedBanner}
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Panel className="space-y-4">
              <h2 className="text-lg font-bold tracking-tight text-ink">1. General details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Target company">
                  <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                    <option value="narinci-academy">Narinci Academy</option>
                    <option value="caspian-tech">Caspian Tech Corp</option>
                  </Select>
                </Field>
                <Field label="Exam title">
                  <Input
                    required
                    placeholder="Senior Backend Engineering Assessment"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </Field>
              </div>
              <Field label="Detailed description & candidate instructions">
                <Textarea
                  placeholder="Describe exam scope, allowed tools, grading criteria, and rules shown before starting..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </Field>
            </Panel>

            <Panel className="space-y-5">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-accent" />
                <h2 className="text-lg font-bold tracking-tight text-ink">2. Availability window & independent duration</h2>
              </div>
              <p className="text-xs font-medium text-ink-muted">
                Example: open the exam between 14:00 and 16:00 while giving each candidate a strict 60-minute timer once they start.
              </p>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Exam date">
                  <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
                </Field>
                <Field label="Window opens">
                  <Input type="time" value={windowStart} onChange={(e) => setWindowStart(e.target.value)} />
                </Field>
                <Field label="Window closes">
                  <Input type="time" value={windowEnd} onChange={(e) => setWindowEnd(e.target.value)} />
                </Field>
              </div>

              <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
                <Field label="Duration — Days">
                  <Input type="number" min={0} max={7} value={durationDays} onChange={(e) => setDurationDays(Number(e.target.value))} />
                </Field>
                <Field label="Duration — Hours">
                  <Input type="number" min={0} max={23} value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} />
                </Field>
                <Field label="Duration — Minutes">
                  <Input type="number" min={0} max={59} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} />
                </Field>
              </div>
              <div className="font-mono text-xs font-bold text-ink">
                Effective candidate timer: {totalDurationMinutes} minutes ({durationDays}d {durationHours}h {durationMinutes}m)
              </div>
            </Panel>

            <Panel className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold tracking-tight text-ink">3. Questions ({questions.length})</h2>
                <span className="font-mono text-xs font-bold text-ink-muted">
                  Assigned: {questions.reduce((s, q) => s + q.points, 0)} / {maxPoints} pts
                </span>
              </div>

              {!validation.valid ? (
                <div className="rounded-2xl border border-status-warn/30 bg-status-warn-bg px-4 py-3 text-xs font-bold text-status-warn">
                  {validation.errors.join(" — ")}
                </div>
              ) : null}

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

              <div className="space-y-4 border-t border-border pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Question type">
                    <Select value={qType} onChange={(e) => setQType(e.target.value as QuestionType)}>
                      <option value="multiple_choice">Options (Multiple choice)</option>
                      <option value="open_text">Open question (Written answer)</option>
                    </Select>
                  </Field>
                  <Field label="Points">
                    <Input type="number" min={1} value={qPoints} onChange={(e) => setQPoints(Number(e.target.value))} />
                  </Field>
                </div>

                <Field label="Question prompt">
                  <Textarea value={qPrompt} onChange={(e) => setQPrompt(e.target.value)} placeholder="Type the question..." />
                </Field>

                {qType === "multiple_choice" ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Option A">
                        <Input value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="First answer choice" />
                      </Field>
                      <Field label="Option B">
                        <Input value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="Second answer choice" />
                      </Field>
                      <Field label="Option C (optional)">
                        <Input value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Third answer choice" />
                      </Field>
                      <Field label="Option D (optional)">
                        <Input value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Fourth answer choice" />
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

                <Button variant="secondary" onClick={addQuestion}>
                  <Plus className="h-4 w-4" />
                  Add question to exam
                </Button>
              </div>
            </Panel>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <Panel className="space-y-4">
              <div className="flex items-center gap-2">
                <Shuffle className="h-5 w-5 text-accent" />
                <h2 className="text-lg font-bold tracking-tight text-ink">Randomization & grading</h2>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Max points">
                  <Input type="number" min={1} value={maxPoints} onChange={(e) => setMaxPoints(Number(e.target.value))} />
                </Field>
                <Field label="Pass threshold">
                  <Input type="number" min={0} value={passThreshold} onChange={(e) => setPassThreshold(Number(e.target.value))} />
                </Field>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-start gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5 cursor-pointer">
                  <input type="checkbox" className="mt-1" checked={randomizeQuestions} onChange={(e) => setRandomizeQuestions(e.target.checked)} />
                  <div>
                    <div className="text-sm font-bold text-ink">Mix question order</div>
                    <div className="text-xs font-medium text-ink-muted">Every candidate receives questions in a unique shuffled order.</div>
                  </div>
                </label>

                <label className="flex items-start gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5 cursor-pointer">
                  <input type="checkbox" className="mt-1" checked={randomizeOptions} onChange={(e) => setRandomizeOptions(e.target.checked)} />
                  <div>
                    <div className="text-sm font-bold text-ink">Mix answer choices</div>
                    <div className="text-xs font-medium text-ink-muted">Shuffles A/B/C/D options inside every multiple-choice question.</div>
                  </div>
                </label>

                <label className="flex items-start gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5 cursor-pointer">
                  <input type="checkbox" className="mt-1" checked={!showResultsImmediately} onChange={(e) => setShowResultsImmediately(!e.target.checked)} />
                  <div>
                    <div className="text-sm font-bold text-ink">Hide results after finish</div>
                    <div className="text-xs font-medium text-ink-muted">Candidates see only submission confirmation until admins release scores.</div>
                  </div>
                </label>
              </div>
            </Panel>

            <Panel className="space-y-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-accent" />
                <h2 className="text-lg font-bold tracking-tight text-ink">Kiosk & anti-cheat lock</h2>
              </div>

              <label className="flex items-start gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5 cursor-pointer">
                <input type="checkbox" className="mt-1" checked={kioskMode} onChange={(e) => setKioskMode(e.target.checked)} />
                <div>
                  <div className="text-sm font-bold text-ink">Fullscreen desktop kiosk lock</div>
                  <div className="text-xs font-medium text-ink-muted">Forces fullscreen inside the Tauri Candidate App and disables exit shortcuts.</div>
                </div>
              </label>

              <label className="flex items-start gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5 cursor-pointer">
                <input type="checkbox" className="mt-1" checked={blockTabSwitch} onChange={(e) => setBlockTabSwitch(e.target.checked)} />
                <div>
                  <div className="text-sm font-bold text-ink">Block Alt+Tab & browser switching</div>
                  <div className="text-xs font-medium text-ink-muted">Detects window blur and logs every focus-loss violation to the exam session.</div>
                </div>
              </label>

              <Field label="Max allowed violations before auto-flag">
                <Input type="number" min={1} max={20} value={maxViolations} onChange={(e) => setMaxViolations(Number(e.target.value))} />
              </Field>
            </Panel>
          </div>
        </div>
      </form>
    </AdminShell>
  );
}
