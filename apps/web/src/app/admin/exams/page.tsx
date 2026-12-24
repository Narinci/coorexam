"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FilePlus2 } from "lucide-react";
import { Badge, Button, DataTable, PageHeader, Select } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface ExamRow {
  id: string;
  companyId: string;
  title: string;
  status: string;
  durationMinutes: number;
  maxPoints: number;
}

interface CompanyOption {
  id: string;
  name: string;
}

export default function AdminExamsPage() {
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [companyFilter, setCompanyFilter] = useState("all");

  useEffect(() => {
    fetch("/api/admin/exams")
      .then((res) => (res.ok ? res.json() : { exams: [] }))
      .then((data: { exams?: ExamRow[] }) => {
        if (Array.isArray(data.exams)) setExams(data.exams);
      })
      .catch(() => {});

    fetch("/api/admin/companies")
      .then((res) => (res.ok ? res.json() : { companies: [] }))
      .then((data: { companies?: CompanyOption[] }) => {
        if (Array.isArray(data.companies)) setCompanies(data.companies);
      })
      .catch(() => {});
  }, []);

  const companyNameById = new Map(companies.map((c) => [c.id, c.name]));
  const filtered = companyFilter === "all" ? exams : exams.filter((e) => e.companyId === companyFilter);

  return (
    <AdminShell section="super">
      <PageHeader
        title="Exams"
        actions={
          <>
            <Select
              aria-label="Filter by company"
              className="w-48 rounded-full"
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
            >
              <option value="all">All companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
            <Link href="/admin/exams/new">
              <Button variant="primary">
                <FilePlus2 className="h-4 w-4" />
                Create exam
              </Button>
            </Link>
          </>
        }
      />

      <DataTable
        headers={["Exam", "Company", "Duration", "Max points", "Status", ""]}
        empty="No exams created yet."
        rows={filtered.map((exam) => [
          exam.title,
          companyNameById.get(exam.companyId) ?? "Unknown",
          <span key={`${exam.id}-d`} className="font-mono text-xs">{exam.durationMinutes} min</span>,
          <span key={`${exam.id}-p`} className="font-mono text-xs">{exam.maxPoints} pts</span>,
          <Badge key={`${exam.id}-s`} tone={exam.status === "live" ? "live" : "neutral"}>{exam.status}</Badge>,
          <Link key={`${exam.id}-o`} href={`/admin/exams/${exam.id}`}>
            <Button size="sm" variant="dark">Open</Button>
          </Link>,
        ])}
      />
    </AdminShell>
  );
}
