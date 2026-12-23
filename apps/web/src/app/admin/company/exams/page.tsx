"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, DataTable, PageHeader, Select } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";
import { COMPANIES, getCompanyBySlug, getExamsForCompany } from "@/lib/companies";

export default function CompanyExamsPage() {
  const [companySlug, setCompanySlug] = useState(COMPANIES[0].slug);
  const company = getCompanyBySlug(companySlug);
  const exams = getExamsForCompany(company.slug);

  return (
    <AdminShell section="company" brandTitle={company.name} accentColor={company.accentColor}>
      <PageHeader
        title={`${company.name} exams`}
        actions={
          <Select
            aria-label="Active company"
            className="w-48 rounded-full"
            value={companySlug}
            onChange={(e) => setCompanySlug(e.target.value)}
          >
            {COMPANIES.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </Select>
        }
      />

      <DataTable
        headers={["Exam", "Window", "Duration", "Enrolled", "Passed", "Security", "Status", ""]}
        empty="No exams assigned."
        rows={exams.map((exam) => [
          exam.title,
          <span key={`${exam.id}-w`} className="font-mono text-xs text-ink-muted">{exam.window}</span>,
          <span key={`${exam.id}-d`} className="font-mono text-xs">{exam.duration}</span>,
          exam.enrolled,
          exam.passed,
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
