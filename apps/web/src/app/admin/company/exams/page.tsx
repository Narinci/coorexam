"use client";

import Link from "next/link";
import { Badge, Button, DataTable, PageHeader } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

const companyExams = [
  {
    id: "exam-backend-2026",
    title: "Backend Engineering Certification",
    window: "2026-12-24 14:00 - 16:00",
    duration: "60 min",
    enrolled: 48,
    passed: "39 (81%)",
    security: "Kiosk + No Alt+Tab",
    status: "Live" as const,
  },
  {
    id: "exam-security-101",
    title: "Information Security Fundamentals",
    window: "2026-12-25 10:00 - 12:00",
    duration: "45 min",
    enrolled: 32,
    passed: "Pending",
    security: "Kiosk + Shuffled",
    status: "Scheduled" as const,
  },
  {
    id: "exam-data-2026",
    title: "SQL & Data Reliability Assessment",
    window: "2026-12-18 09:00 - 11:00",
    duration: "60 min",
    enrolled: 64,
    passed: "49 (76%)",
    security: "Kiosk + Results Hidden",
    status: "Closed" as const,
  },
];

export default function CompanyExamsPage() {
  return (
    <AdminShell section="company">
      <PageHeader
        title="Exams"
        description="Monitor assigned company exams, review candidate progress, grade open-text answers, and inspect reports."
      />

      <DataTable
        headers={["Exam", "Availability window", "Duration", "Enrolled", "Passed", "Security", "Status", "Details"]}
        empty="No exams assigned to this company yet."
        rows={companyExams.map((exam) => [
          exam.title,
          <span key={`${exam.id}-w`} className="font-mono text-xs text-ink-muted">{exam.window}</span>,
          <span key={`${exam.id}-d`} className="font-mono text-xs">{exam.duration}</span>,
          <span key={`${exam.id}-e`} className="font-mono text-xs">{exam.enrolled}</span>,
          <span key={`${exam.id}-p`} className="font-mono text-xs font-bold">{exam.passed}</span>,
          <Badge key={`${exam.id}-sec`} tone="neutral">{exam.security}</Badge>,
          <Badge key={`${exam.id}-s`} tone={exam.status === "Live" ? "live" : exam.status === "Scheduled" ? "accent" : "neutral"}>
            {exam.status}
          </Badge>,
          <Link key={`${exam.id}-l`} href={`/admin/exams/${exam.id}`}>
            <Button size="sm" variant="dark">Open</Button>
          </Link>,
        ])}
      />
    </AdminShell>
  );
}
