"use client";

import { useState } from "react";
import { CheckCircle2, Clock, Download, Plus, ShieldAlert } from "lucide-react";
import { validateExamForPublish, type PublishQuestionInput } from "@coreexam/shared";
import { Badge, Button, DataTable, Field, Input, PageHeader, Panel, Select, Tabs, Textarea } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface WorkspaceQuestion extends PublishQuestionInput {
  prompt: string;
}

export default function ExamWorkspaceClient({ examId }: { examId: string }) {
  const [tab, setTab] = useState("questions");
  const [maxPoints, setMaxPoints] = useState(100);
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [passThreshold, setPassThreshold] = useState(60);
  const [kioskMode, setKioskMode] = useState(true);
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

  return (
    <AdminShell section="company">
      <PageHeader
        title={`Exam workspace`}
        description={`Exam ID: ${examId} — Manage questions, candidates, manual grading, reports, and kiosk rules.`}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={validation.valid ? "live" : "warn"}>
              {validation.valid ? "Ready to publish" : `${validation.errors.length} publish issue`}
            </Badge>
            <Button disabled={!validation.valid}>Publish exam</Button>
          </div>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { id: "questions", label: "Questions", count: questions.length },
          { id: "candidates", label: "Candidates", count: 2 },
          { id: "results", label: "Results", count: 1 },
          { id: "reports", label: "Reports", count: 1 },
          { id: "settings", label: "Settings" },
        ]}
      >
        {tab === "questions" ? (
          <div className="space-y-6">
            {!validation.valid ? (
              <div className="rounded-[var(--radius-md)] border border-status-warn/30 bg-status-warn-bg p-4 text-xs font-bold text-status-warn">
                {validation.errors.join(" — ")}
              </div>
            ) : null}

            <DataTable
              headers={["#", "Question", "Type", "Points"]}
              empty="No questions added yet."
              rows={questions.map((q, index) => [
                <span key={q.id} className="font-mono text-xs">{index + 1}</span>,
                q.prompt,
                <Badge key={`${q.id}-t`} tone="neutral">
                  {q.type === "multiple_choice" ? "Multiple choice" : "Open text"}
                </Badge>,
                <span key={`${q.id}-p`} className="font-mono text-xs font-bold">{q.points} pts</span>,
              ])}
            />

            <Panel className="space-y-4">
              <h2 className="text-base font-bold text-ink">Add question</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Question type">
                  <Select value={newType} onChange={(e) => setNewType(e.target.value as "multiple_choice" | "open_text")}>
                    <option value="open_text">Open text</option>
                    <option value="multiple_choice">Multiple choice</option>
                  </Select>
                </Field>
                <Field label="Points">
                  <Input type="number" min={1} value={newPoints} onChange={(e) => setNewPoints(Number(e.target.value))} />
                </Field>
              </div>
              <Field label="Prompt">
                <Textarea placeholder="Write the question prompt..." value={newPrompt} onChange={(e) => setNewPrompt(e.target.value)} />
              </Field>
              <Button onClick={addQuestion}>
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
            <div className="flex justify-end">
              <Button variant="secondary" size="sm">
                <Download className="h-4 w-4" />
                Export Excel (.xlsx)
              </Button>
            </div>
            <DataTable
              headers={["Candidate", "Auto score", "Manual review", "Outcome"]}
              empty="No submitted sessions yet."
              rows={[
                [
                  "Nigar Aliyeva",
                  <span key="r1-s" className="font-mono text-xs font-bold">40 / 100</span>,
                  <Badge key="r1-m" tone="warn">60 pts pending</Badge>,
                  <Button key="r1-g" size="sm" variant="secondary">Grade open answers</Button>,
                ],
              ]}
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
              Require fullscreen kiosk lock in Desktop Candidate App
            </label>
            <Button>Save settings</Button>
          </Panel>
        ) : null}
      </Tabs>
    </AdminShell>
  );
}
