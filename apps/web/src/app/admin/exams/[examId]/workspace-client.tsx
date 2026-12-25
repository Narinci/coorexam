"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Radio, Trash2 } from "lucide-react";
import { resultsToCsv, type ResultExportRow } from "@coreexam/shared";
import { Badge, Button, DataTable, Field, Input, Modal, PageHeader, Panel, Select, Tabs } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";
import { downloadJson, downloadTextFile } from "@/lib/download";

interface ExamDetail {
  id: string;
  title: string;
  status: string;
  durationMinutes: number;
  maxPoints: number;
  passThreshold: number;
  kioskMode: boolean;
}

interface WorkspaceQuestion {
  id: string;
  type: "multiple_choice" | "open_text";
  prompt: string;
  points: number;
}

interface SessionRow {
  sessionId: string;
  candidateId: string;
  candidateName: string;
  email: string;
  status: string;
  earnedPoints: number | null;
  passed: boolean | null;
  focusViolations: number;
  startedAt: string | null;
  submittedAt: string | null;
}

interface ReportRow {
  id: string;
  questionId: string;
  questionPrompt: string;
  candidateName: string;
  reason: string;
  status: string;
  createdAt: string;
}

export default function ExamWorkspaceClient({ examId }: { examId: string }) {
  const router = useRouter();
  const [tab, setTab] = useState("results");
  const [loading, setLoading] = useState(true);
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [questions, setQuestions] = useState<WorkspaceQuestion[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [maxPoints, setMaxPoints] = useState(100);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [passThreshold, setPassThreshold] = useState(60);
  const [kioskMode, setKioskMode] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteDelayHours, setDeleteDelayHours] = useState(24);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/exams/${examId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            exam?: ExamDetail;
            questions?: WorkspaceQuestion[];
            sessions?: SessionRow[];
            reports?: ReportRow[];
          } | null,
        ) => {
          if (!active || !data?.exam) {
            if (active) setLoading(false);
            return;
          }
          setExam(data.exam);
          setMaxPoints(data.exam.maxPoints);
          setDurationMinutes(data.exam.durationMinutes);
          setPassThreshold(data.exam.passThreshold);
          setKioskMode(data.exam.kioskMode);
          setQuestions(data.questions ?? []);
          setSessions(data.sessions ?? []);
          setReports(data.reports ?? []);
          setLoading(false);
        },
      )
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [examId]);

  const submittedSessions = sessions.filter((s) => s.status === "submitted" || s.status === "expired");
  const exportRows: ResultExportRow[] = submittedSessions.map((s) => ({
    candidateName: s.candidateName,
    email: s.email,
    autoPoints: s.earnedPoints ?? 0,
    manualPoints: 0,
    maxPoints: exam?.maxPoints ?? maxPoints,
    status: s.passed ? "Passed" : "Failed",
    submittedAt: s.submittedAt ?? "",
  }));

  async function toggleStatus() {
    if (!exam) return;
    const nextStatus = exam.status === "live" ? "closed" : "live";
    const res = await fetch(`/api/admin/exams/${exam.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = (await res.json()) as { exam?: ExamDetail; error?: string };
    if (res.ok && data.exam) {
      setExam(data.exam);
      setNotice(nextStatus === "live" ? "Exam is now live." : "Exam closed.");
    } else {
      setNotice(data.error ?? "Failed to update status.");
    }
  }

  async function saveSettings() {
    if (!exam) return;
    const res = await fetch(`/api/admin/exams/${exam.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ durationMinutes, maxPoints, passThreshold, kioskMode }),
    });
    const data = (await res.json()) as { exam?: ExamDetail; error?: string };
    if (res.ok && data.exam) {
      setExam(data.exam);
      setNotice("Settings saved.");
    } else {
      setNotice(data.error ?? "Failed to save settings.");
    }
  }

  async function confirmDelete() {
    if (!exam) return;
    const res = await fetch(`/api/admin/exams/${exam.id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delayHours: deleteDelayHours }),
    });
    if (res.ok) {
      setDeleteOpen(false);
      router.push("/admin/system/trash");
    }
  }

  return (
    <AdminShell section="company">
      <PageHeader
        title={exam ? exam.title : loading ? "Loading exam..." : "Exam not found"}
        actions={
          exam ? (
            <>
              <Badge tone={exam.status === "live" ? "live" : "neutral"}>{exam.status}</Badge>
              <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
              <Button variant={exam.status === "live" ? "secondary" : "primary"} onClick={toggleStatus}>
                <Radio className="h-4 w-4" />
                {exam.status === "live" ? "Close" : "Go live"}
              </Button>
            </>
          ) : undefined
        }
      />

      {notice ? (
        <div className="rounded-2xl border border-status-live/30 bg-status-live-bg px-4 py-3 text-xs font-bold text-status-live">
          {notice}
        </div>
      ) : null}

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { id: "results", label: "Results", count: submittedSessions.length },
          { id: "candidates", label: "Sessions", count: sessions.length },
          { id: "questions", label: "Questions", count: questions.length },
          { id: "reports", label: "Reports", count: reports.length },
          { id: "settings", label: "Settings" },
        ]}
      >
        {tab === "results" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={exportRows.length === 0}
                onClick={() => downloadJson(`${exam?.title ?? examId}-results.json`, exportRows)}
              >
                <Download className="h-4 w-4" />
                Export JSON
              </Button>
              <Button
                variant="dark"
                size="sm"
                disabled={exportRows.length === 0}
                onClick={() =>
                  downloadTextFile(`${exam?.title ?? examId}-results.csv`, resultsToCsv(exportRows), "text/csv")
                }
              >
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </div>
            <DataTable
              headers={["Candidate", "Email", "Score", "Violations", "Outcome", "Submitted"]}
              empty="No submitted sessions yet."
              rows={submittedSessions.map((s) => [
                s.candidateName,
                <span key={`${s.sessionId}-e`} className="font-mono text-xs text-ink-muted">{s.email}</span>,
                <span key={`${s.sessionId}-p`} className="font-mono text-xs font-bold">
                  {s.earnedPoints ?? 0} / {exam?.maxPoints ?? maxPoints}
                </span>,
                <span key={`${s.sessionId}-v`} className="font-mono text-xs">{s.focusViolations}</span>,
                <Badge key={`${s.sessionId}-o`} tone={s.passed ? "live" : "danger"}>
                  {s.passed ? "Passed" : "Failed"}
                </Badge>,
                <span key={`${s.sessionId}-t`} className="font-mono text-xs text-ink-muted">
                  {s.submittedAt ? new Date(s.submittedAt).toLocaleString() : "-"}
                </span>,
              ])}
            />
          </div>
        ) : null}

        {tab === "candidates" ? (
          <DataTable
            headers={["Candidate", "Email", "Status", "Score", "Violations"]}
            empty="No candidates have started this exam yet."
            rows={sessions.map((s) => [
              s.candidateName,
              <span key={`${s.sessionId}-ce`} className="font-mono text-xs text-ink-muted">{s.email}</span>,
              <Badge key={`${s.sessionId}-cs`} tone={s.status === "submitted" ? "live" : "neutral"}>
                {s.status}
              </Badge>,
              <span key={`${s.sessionId}-cp`} className="font-mono text-xs font-bold">
                {s.earnedPoints !== null ? `${s.earnedPoints} / ${exam?.maxPoints ?? maxPoints}` : "-"}
              </span>,
              <span key={`${s.sessionId}-cv`} className="font-mono text-xs">{s.focusViolations}</span>,
            ])}
          />
        ) : null}

        {tab === "questions" ? (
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
        ) : null}

        {tab === "reports" ? (
          <DataTable
            headers={["Question", "Candidate", "Report", "Status"]}
            empty="No flagged questions."
            rows={reports.map((r) => [
              r.questionPrompt,
              r.candidateName,
              r.reason,
              <Badge key={`${r.id}-s`} tone={r.status === "resolved" ? "live" : "warn"}>{r.status}</Badge>,
            ])}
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
            <Button variant="primary" onClick={saveSettings}>Save settings</Button>
          </Panel>
        ) : null}
      </Tabs>

      <Modal open={deleteOpen} title="Schedule exam deletion" onClose={() => setDeleteOpen(false)}>
        <div className="space-y-4">
          <p className="text-sm font-medium text-ink-muted">
            This exam will move to Trash Bin and wait for the cooling period before permanent deletion.
          </p>
          <Field label="Cooling period">
            <Select value={String(deleteDelayHours)} onChange={(e) => setDeleteDelayHours(Number(e.target.value))}>
              <option value="24">24 hours (1 day)</option>
              <option value="48">48 hours (2 days)</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={confirmDelete}>
              Move to Trash Bin ({deleteDelayHours}h delay)
            </Button>
          </div>
        </div>
      </Modal>
    </AdminShell>
  );
}
