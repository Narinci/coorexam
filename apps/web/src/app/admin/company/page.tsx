"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import type { ExamStatus } from "@coreexam/shared";
import { Badge, Button, DataTable, Field, Input, Modal, PageHeader, Panel, StatStrip } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface ExamRow {
  id: string;
  title: string;
  status: ExamStatus;
  durationMinutes: number;
  maxPoints: number;
  candidates: number;
}

const statusTone: Record<ExamStatus, "neutral" | "accent" | "live" | "warn"> = {
  draft: "neutral",
  published: "accent",
  live: "live",
  closed: "warn",
};

export default function CompanyDashboardPage() {
  const [exams, setExams] = useState<ExamRow[]>([
    { id: "exam-backend-2026", title: "Backend Engineering Certification", status: "live", durationMinutes: 90, maxPoints: 100, candidates: 48 },
    { id: "exam-security-101", title: "Information Security Fundamentals", status: "draft", durationMinutes: 45, maxPoints: 100, candidates: 0 },
  ]);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [maxPoints, setMaxPoints] = useState(100);

  function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    const id = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    setExams((prev) => [
      { id: `${id}-${Date.now().toString().slice(-4)}`, title: title.trim(), status: "draft", durationMinutes, maxPoints, candidates: 0 },
      ...prev,
    ]);
    setTitle("");
    setOpen(false);
  }

  return (
    <AdminShell section="company">
      <PageHeader
        title="Exams"
        description="Create assessments, manage question banks, monitor live sessions, and grade submissions."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Create exam
          </Button>
        }
      />

      <StatStrip
        items={[
          { label: "Total exams", value: exams.length, detail: "Organization workspace" },
          { label: "Live now", value: exams.filter((e) => e.status === "live").length, detail: "Active sessions" },
          { label: "Enrolled candidates", value: exams.reduce((s, e) => s + e.candidates, 0), detail: "Assigned seats" },
          { label: "Pending grading", value: 4, detail: "Open-text answers" },
        ]}
      />

      <DataTable
        headers={["Exam title", "Status", "Duration", "Max points", "Candidates", "Workspace"]}
        empty="No exams created yet. Create your first exam to get started."
        rows={exams.map((exam) => [
          exam.title,
          <Badge key={`${exam.id}-s`} tone={statusTone[exam.status]}>{exam.status}</Badge>,
          <span key={`${exam.id}-d`} className="font-mono text-xs">{exam.durationMinutes} min</span>,
          <span key={`${exam.id}-p`} className="font-mono text-xs">{exam.maxPoints} pts</span>,
          <span key={`${exam.id}-c`} className="font-mono text-xs">{exam.candidates}</span>,
          <Link key={`${exam.id}-l`} href={`/admin/exams/${exam.id}`}>
            <Button size="sm" variant="secondary">Open workspace</Button>
          </Link>,
        ])}
      />

      <Panel className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-ink">Organization branding</h2>
          <p className="text-xs font-medium text-ink-muted">
            Displayed on your branded login page and inside the Candidate Desktop App.
          </p>
        </div>
        <div className="grid max-w-xl gap-4 sm:grid-cols-2">
          <Field label="Organization name">
            <Input defaultValue="Narinci Academy" />
          </Field>
          <Field label="Login slug">
            <Input defaultValue="narinci-academy" />
          </Field>
        </div>
        <div>
          <Button variant="secondary" size="sm">Save branding</Button>
        </div>
      </Panel>

      <Modal open={open} title="Create exam" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Exam title">
            <Input required placeholder="Quarterly Compliance Assessment" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Duration (minutes)">
              <Input type="number" min={1} max={480} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} />
            </Field>
            <Field label="Max points">
              <Input type="number" min={1} max={10000} value={maxPoints} onChange={(e) => setMaxPoints(Number(e.target.value))} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create draft</Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
