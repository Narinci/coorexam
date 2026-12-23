"use client";

import { DataTable, PageHeader } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

export default function CompanyExamsPage() {
  return (
    <AdminShell section="company">
      <PageHeader title="Exams" />
      <DataTable
        headers={["Exam", "Window", "Duration", "Enrolled", "Passed", "Security", "Status", ""]}
        empty="No exams assigned yet."
        rows={[]}
      />
    </AdminShell>
  );
}
