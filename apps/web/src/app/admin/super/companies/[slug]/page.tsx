import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, FilePlus2 } from "lucide-react";
import { Badge, Button, DataTable, PageHeader, StatStrip } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";
import { CompanyCandidatesPanel } from "@/components/company-candidates";
import { getCompanyBySlug, getExamsForCompany } from "@/lib/companies";

async function CompanyExamsView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const company = getCompanyBySlug(slug) ?? {
    id: slug,
    name: slug,
    slug,
    accentColor: "#f05a1a",
    managers: 0,
    candidates: 0,
    passRate: "0%",
    status: "Active" as const,
  };
  const exams = getExamsForCompany(company.slug);

  return (
    <AdminShell section="super" brandTitle={company.name} accentColor={company.accentColor}>
      <PageHeader
        title={company.name}
        actions={
          <>
            <Link href="/admin/super">
              <Button variant="secondary" size="sm">
                <ArrowLeft className="h-4 w-4" />
                All companies
              </Button>
            </Link>
            <Link href={`/admin/exams/new?company=${company.slug}`}>
              <Button variant="primary" size="sm">
                <FilePlus2 className="h-4 w-4" />
                Create exam
              </Button>
            </Link>
          </>
        }
      />

      <StatStrip
        items={[
          { label: "Exams", value: exams.length },
          { label: "Candidates", value: company.candidates },
          { label: "Pass rate", value: company.passRate },
          { label: "Managers", value: company.managers },
        ]}
      />

      <DataTable
        headers={["Exam", "Window", "Duration", "Enrolled", "Passed", "Security", "Status", ""]}
        empty={`No exams assigned to ${company.name}.`}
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

      <CompanyCandidatesPanel companySlug={company.slug} companyName={company.name} />
    </AdminShell>
  );
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense>
      <CompanyExamsView params={params} />
    </Suspense>
  );
}
