"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { CheckCircle2, Clock, Download, FileJson, Plus, ShieldAlert, Trash2, Upload } from "lucide-react";
import {
  QUESTION_IMPORT_TEMPLATE,
  parseQuestionsJson,
  resultsToCsv,
  validateExamForPublish,
  type PublishQuestionInput,
  type ResultExportRow,
} from "@coreexam/shared";
import { Badge, Button, DataTable, Field, Input, Modal, PageHeader, Panel, Select, Tabs, Textarea } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";
import { downloadJson, downloadTextFile } from "@/lib/download";

interface WorkspaceQuestion extends PublishQuestionInput {
  prompt: string;
}

const SAMPLE_RESULTS: ResultExportRow[] = [
  {
    candidateName: "Nigar Aliyeva",
    email: "nigar@caspian.tech",
    autoPoints: 40,
    manualPoints: 48,
    maxPoints: 100,
    status: "Passed",
    submittedAt: "2026-12-24T10:42:00Z",
  },
  {
    candidateName: "Tural Hasanov",
    email: "tural@narinci.io",
    autoPoints: 30,
    manualPoints: 22,
    maxPoints: 100,
    status: "Failed",
    submittedAt: "2026-12-24T10:55:00Z",
  },
];

export default function ExamWorkspaceClient({ examId }: { examId: string }) {
  const questionFileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState("questions");
  const [maxPoints, setMaxPoints] = useState(100);
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [passThreshold, setPassThreshold] = useState(60);
  const [kioskMode, setKioskMode] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteDelayHours, setDeleteDelayHours] = useState(24);
  const [scheduledDeleteMsg, setScheduledDeleteMsg] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [questions, setQuestions] = useState<WorkspaceQuestion[]>([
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
      prompt: "Explain how syncVersion prevents stale offline writes from overwriting newer answers.",
      points: 60,
    },
  ]);

  const [newPrompt, setNewPrompt] = useState("");
  const [newPoints, setNewPoints] = useState(20);
  const [newType, setNewType] = useState<"multiple_choice" | "open_text">("open_text");

  const validation = validateExamForPublish({ maxPoints }, questions, []);

  function addQuestion() {
    if (!newPrompt.trim()) return;
    setQuestions((prev) => [
      ...prev,
      {
        id: `q${prev.length + 1}`,
        type: newType,
        prompt: newPrompt.trim(),
        points: newPoints,
        options:
          newType === "multiple_choice"
            ? [
                { id: "a", text: "Option A" },
                { id: "b", text: "Option B" },
              ]
            : undefined,
        correctOptionIds: newType === "multiple_choice" ? ["a"] : undefined,
      },
    ]);
    setNewPrompt("");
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
    const added: WorkspaceQuestion[] = parsed.items.map((item, idx) => ({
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

  return (
    <AdminShell section="company">
      <PageHeader
        title={`Exam ${examId}`}
        actions={
          <>
            <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-3.5 w-3.5" />
              Delete exam
            </Button>
            <Button variant="primary" disabled={!validation.valid}>Publish</Button>
          </>
        }
      />

      {scheduledDeleteMsg ? (
        <div className="rounded-2xl border border-status-warn/30 bg-status-warn-bg px-4 py-3 text-xs font-bold text-status-warn">
          {scheduledDeleteMsg}
        </div>
      ) : null}

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { id: "questions", label: "Questions", count: questions.length },
          { id: "candidates", label: "Candidates", count: 2 },
          { id: "results", label: "Results", count: SAMPLE_RESULTS.length },
          { id: "reports", label: "Reports", count: 1 },
          { id: "settings", label: "Settings" },
        ]}
      >
        {tab === "questions" ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <input
                ref={questionFileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleImportQuestions}
              />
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
                onClick={() =>
                  downloadJson(
                    `${examId}-questions.json`,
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

            {importNotice ? (
              <div className="rounded-2xl border border-border bg-surface-subtle px-4 py-2.5 text-xs font-bold text-ink">
                {importNotice}
              </div>
            ) : null}

            <DataTable
              headers={["#", "Question", "Type", "Points"]}
              empty="No questions added yet."
              rows={questions.map((q, index) => [
                <span key={q.id} className="font-mono text-xs">{index + 1}</span>,
                q.prompt,
                <Badge key={`${q.id}-t`} tone="neutral">
                  {q.type === "multiple_choice" ? "Options" : "Open question"}
                </Badge>,
                <span key={`${q.id}-p`} className="font-mono text-xs font-bold">{q.points} pts</span>,
              ])}
            />

            <Panel className="space-y-4">
              <h2 className="text-base font-bold text-ink">Add question</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Question type">
                  <Select value={newType} onChange={(e) => setNewType(e.target.value as "multiple_choice" | "open_text")}>
                    <option value="open_text">Open question</option>
                    <option value="multiple_choice">Options</option>
                  </Select>
                </Field>
                <Field label="Points">
                  <Input type="number" min={1} value={newPoints} onChange={(e) => setNewPoints(Number(e.target.value))} />
                </Field>
              </div>
              <Field label="Prompt">
                <Textarea placeholder="Write the question prompt..." value={newPrompt} onChange={(e) => setNewPrompt(e.target.value)} />
              </Field>
              <Button variant="dark" onClick={addQuestion}>
                <Plus className="h-4 w-4" />
                Add question
              </Button>
            </Panel>
          </div>
        ) : null}

        {tab === "candidates" ? (
          <DataTable
            headers={["Candidate", "Status", "Time left", "Controls"]}
            empty="No candidates enrolled."
            rows={[
              [
                "Nigar Aliyeva",
                <Badge key="c1-s" tone="live">In progress</Badge>,
                <span key="c1-t" className="font-mono text-xs">42:18</span>,
                <div key="c1-a" className="flex gap-2">
                  <Button size="sm" variant="secondary">
                    <Clock className="h-3.5 w-3.5" />
                    +10 min
                  </Button>
                  <Button size="sm" variant="ghost">Reset session</Button>
                </div>,
              ],
              [
                "Tural Hasanov",
                <Badge key="c2-s" tone="neutral">Not started</Badge>,
                <span key="c2-t" className="font-mono text-xs">90:00</span>,
                <Button key="c2-a" size="sm" variant="secondary">Print access code</Button>,
              ],
            ]}
          />
        ) : null}

        {tab === "results" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => downloadJson(`${examId}-results.json`, SAMPLE_RESULTS)}>
                <Download className="h-4 w-4" />
                Export JSON
              </Button>
              <Button
                variant="dark"
                size="sm"
                onClick={() => downloadTextFile(`${examId}-results.csv`, resultsToCsv(SAMPLE_RESULTS), "text/csv")}
              >
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </div>
            <DataTable
              headers={["Candidate", "Email", "Auto points", "Manual points", "Total", "Outcome"]}
              empty="No submitted sessions yet."
              rows={SAMPLE_RESULTS.map((r) => [
                r.candidateName,
                <span key={`${r.email}-e`} className="font-mono text-xs text-ink-muted">{r.email}</span>,
                <span key={`${r.email}-a`} className="font-mono text-xs">{r.autoPoints}</span>,
                <span key={`${r.email}-m`} className="font-mono text-xs">{r.manualPoints}</span>,
                <span key={`${r.email}-t`} className="font-mono text-xs font-bold">
                  {r.autoPoints + r.manualPoints} / {r.maxPoints}
                </span>,
                <Badge key={`${r.email}-s`} tone={r.status === "Passed" ? "live" : "danger"}>{r.status}</Badge>,
              ])}
            />
          </div>
        ) : null}

        {tab === "reports" ? (
          <DataTable
            headers={["Question", "Candidate report", "Status", "Action"]}
            empty="No flagged questions."
            rows={[
              [
                <span key="rep1-q" className="font-mono text-xs">Q1</span>,
                "Option C wording is ambiguous",
                <Badge key="rep1-s" tone="danger">
                  <ShieldAlert className="h-3 w-3" />
                  Open
                </Badge>,
                <Button key="rep1-a" size="sm" variant="secondary">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark resolved
                </Button>,
              ],
            ]}
          />
        ) : null}

        {tab === "settings" ? (
          <Panel className="max-w-xl space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <Field label="Duration (min)">
                <Input type="number" value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} />
              </Field>
              <Field label="Max points">
                <Input type="number" value={maxPoints} onChange={(e) => setMaxPoints(Number(e.target.value))} />
              </Field>
              <Field label="Pass threshold">
                <Input type="number" value={passThreshold} onChange={(e) => setPassThreshold(Number(e.target.value))} />
              </Field>
            </div>
            <label className="flex items-center gap-2.5 text-sm font-bold text-ink cursor-pointer">
              <input type="checkbox" checked={kioskMode} onChange={(e) => setKioskMode(e.target.checked)} />
              Fullscreen desktop kiosk lock
            </label>
            <Button variant="primary">Save settings</Button>
          </Panel>
        ) : null}
      </Tabs>

      <Modal open={deleteOpen} title="Schedule exam deletion" onClose={() => setDeleteOpen(false)}>
        <div className="space-y-4">
          <p className="text-sm font-medium text-ink-muted">
            This exam contains candidate records and results. It will move to Trash Bin and wait for the cooling period before permanent deletion.
          </p>
          <Field label="Cooling period (Super Admin configurable)">
            <Select value={String(deleteDelayHours)} onChange={(e) => setDeleteDelayHours(Number(e.target.value))}>
              <option value="24">24 hours (1 day)</option>
              <option value="48">48 hours (2 days)</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                setScheduledDeleteMsg(
                  `Exam moved to Trash Bin. Permanent deletion is locked for ${deleteDelayHours} hours.`,
                );
                setDeleteOpen(false);
              }}
            >
              Move to Trash Bin ({deleteDelayHours}h delay)
            </Button>
          </div>
        </div>
      </Modal>
    </AdminShell>
  );
}
