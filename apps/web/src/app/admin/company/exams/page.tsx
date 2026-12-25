"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, Button, DataTable, PageHeader } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface ExamRow {
  id: string;
  title: string;
  status: string;
  durationMinutes: number;
  maxPoints: number;
  kioskMode: boolean;
  enrolledCount: number;
  submittedCount: number;
  passedCount: number;
}

export default function CompanyExamsPage() {
  const [exams, setExams] = useState<ExamRow[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/company-overview")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { exams?: ExamRow[] } | null) => {
        if (active && Array.isArray(data?.exams)) setExams(data.exams);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <AdminShell section="company">
      <PageHeader title="Exams" />
      <DataTable
        headers={["Exam", "Duration", "Submitted", "Passed", "Security", "Status", ""]}
        empty="No exams assigned yet."
        rows={exams.map((exam) => [
          exam.title,
          <span key={`${exam.id}-d`} className="font-mono text-xs">{exam.durationMinutes} min</span>,
          <span key={`${exam.id}-sub`} className="font-mono text-xs">{exam.submittedCount}</span>,
          <span key={`${exam.id}-p`} className="font-mono text-xs">{exam.passedCount}</span>,
          <Badge key={`${exam.id}-k`} tone="neutral">{exam.kioskMode ? "Kiosk" : "Standard"}</Badge>,
          <Badge key={`${exam.id}-s`} tone={exam.status === "live" ? "live" : "neutral"}>{exam.status}</Badge>,
          <Link key={`${exam.id}-o`} href={`/admin/exams/${exam.id}`}>
            <Button size="sm" variant="dark">Open</Button>
          </Link>,
        ])}
      />
    </AdminShell>
  );
}
