import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, FilePlus2 } from "lucide-react";
import { eq, isNull, and } from "drizzle-orm";
import { Badge, Button, DataTable, PageHeader, StatStrip } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";
import { CompanyCandidatesPanel } from "@/components/company-candidates";
import { getDb } from "@/server/db";
import { exams, organizations } from "@/server/db/schema";

async function CompanyExamsView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = getDb();
  const [company] = await db
    .select()
    .from(organizations)
    .where(and(eq(organizations.slug, slug), isNull(organizations.deletedAt)))
    .limit(1);

  const companyExams = company
    ? await db
        .select()
        .from(exams)
        .where(and(eq(exams.companyId, company.id), isNull(exams.deletedAt)))
    : [];

  return (
    <AdminShell
      section="super"
      brandTitle={company?.name ?? slug}
      accentColor={company?.accentColor ?? "#f05a1a"}
    >
      <PageHeader
        title={company?.name ?? slug}
        actions={
          <>
            <Link href="/admin/super">
              <Button variant="secondary" size="sm">
                <ArrowLeft className="h-4 w-4" />
                Companies
              </Button>
            </Link>
            <Link href="/admin/exams/new">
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
          { label: "Exams", value: companyExams.length },
          { label: "Published", value: companyExams.filter((e) => e.status === "published" || e.status === "live").length },
          { label: "Drafts", value: companyExams.filter((e) => e.status === "draft").length },
          { label: "Closed", value: companyExams.filter((e) => e.status === "closed").length },
        ]}
      />

      <DataTable
        headers={["Exam", "Duration", "Max points", "Status", ""]}
        empty="No exams created for this company yet."
        rows={companyExams.map((exam) => [
          exam.title,
          <span key={`${exam.id}-d`} className="font-mono text-xs">{exam.durationMinutes} min</span>,
          <span key={`${exam.id}-p`} className="font-mono text-xs">{exam.maxPoints} pts</span>,
          <Badge key={`${exam.id}-s`} tone={exam.status === "live" ? "live" : "neutral"}>{exam.status}</Badge>,
          <Link key={`${exam.id}-l`} href={`/admin/exams/${exam.id}`}>
            <Button size="sm" variant="dark">Open</Button>
          </Link>,
        ])}
      />

      <CompanyCandidatesPanel companySlug={slug} companyName={company?.name ?? slug} />
    </AdminShell>
  );
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-canvas text-sm font-bold text-ink-muted">Loading...</div>}>
      <CompanyExamsView params={params} />
    </Suspense>
  );
}
