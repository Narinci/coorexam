import { Suspense } from "react";
import { and, eq, isNull } from "drizzle-orm";
import { CompanyControlPanel } from "@/components/company-control-panel";
import { getDb } from "@/server/db";
import { exams, organizations } from "@/server/db/schema";

async function CompanyView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = getDb();
  const [company] = await db
    .select()
    .from(organizations)
    .where(and(eq(organizations.slug, slug), isNull(organizations.deletedAt)))
    .limit(1);

  if (!company) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-8 text-sm font-bold text-ink-muted">
        Company not found.
      </div>
    );
  }

  const companyExams = await db
    .select({
      id: exams.id,
      title: exams.title,
      status: exams.status,
      durationMinutes: exams.durationMinutes,
      maxPoints: exams.maxPoints,
    })
    .from(exams)
    .where(and(eq(exams.companyId, company.id), isNull(exams.deletedAt)));

  return (
    <CompanyControlPanel
      company={{
        id: company.id,
        name: company.name,
        slug: company.slug,
        accentColor: company.accentColor,
      }}
      initialExams={companyExams}
      canManageExams
      showBackToPlatform
    />
  );
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm font-bold text-ink-muted">
          Loading...
        </div>
      }
    >
      <CompanyView params={params} />
    </Suspense>
  );
}
