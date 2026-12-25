"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";
import {
  Badge,
  Button,
  DataTable,
  LollipopChart,
  PageHeader,
  Panel,
  SegmentedProgress,
  StatStrip,
} from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";
import { CompanyCandidatesPanel } from "@/components/company-candidates";

interface CompanyOverview {
  company: { id: string; name: string; slug: string; accentColor: string } | null;
  stats: {
    candidateCount: number;
    examCount: number;
    submittedCount: number;
    passedCount: number;
    passRate: number;
    averageScorePct: number;
    totalViolations: number;
  };
  exams: Array<{
    id: string;
    title: string;
    status: string;
    durationMinutes: number;
    maxPoints: number;
    submittedCount: number;
    passedCount: number;
  }>;
  results: Array<{
    sessionId: string;
    examId: string;
    examTitle: string;
    maxPoints: number;
    candidateName: string;
    email: string;
    earnedPoints: number | null;
    passed: boolean | null;
    submittedAt: string | null;
  }>;
}

export default function CompanyDashboardPage() {
  const [data, setData] = useState<CompanyOverview | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/company-overview")
      .then((res) => (res.ok ? (res.json() as Promise<CompanyOverview>) : null))
      .then((overview) => {
        if (active && overview) setData(overview);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const companyName = data?.company?.name ?? "Company";
  const slug = data?.company?.slug ?? "company";
  const accentColor = data?.company?.accentColor ?? "#f05a1a";
  const stats = data?.stats ?? {
    candidateCount: 0,
    examCount: 0,
    submittedCount: 0,
    passedCount: 0,
    passRate: 0,
    averageScorePct: 0,
    totalViolations: 0,
  };
  const exams = data?.exams ?? [];
  const results = data?.results ?? [];

  const seasonalPassRate = [
    { label: "Spring", shortLabel: "Spring", value: stats.passRate, displayValue: `${stats.passRate}%` },
    { label: "Summer", shortLabel: "Summer", value: 0, displayValue: "0%" },
    { label: "Autumn", shortLabel: "Autumn", value: 0, displayValue: "0%" },
    { label: "Winter", shortLabel: "Winter", value: 0, displayValue: "0%" },
  ];

  return (
    <AdminShell section="company" brandTitle={companyName} accentColor={accentColor}>
      <PageHeader
        title={companyName}
        actions={
          <Link href={`/login/${slug}`}>
            <Button variant="secondary" size="sm">Branded login</Button>
          </Link>
        }
      />

      <StatStrip
        items={[
          { label: "Candidates", value: stats.candidateCount },
          { label: "Pass rate", value: `${stats.passRate}%` },
          { label: "Passed", value: stats.passedCount },
          { label: "Exams", value: stats.examCount },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <LollipopChart
            title="Pass Rate"
            subtitle="Seasonal average"
            headline={`${stats.passRate}%`}
            headlineNote={companyName}
            icon={<TrendingUp className="h-5 w-5" />}
            points={seasonalPassRate}
          />

          <SegmentedProgress
            title="Candidate Progress"
            segments={[
              { label: "Candidates", value: stats.candidateCount, bars: 4, tone: "muted" },
              { label: "Submitted", value: stats.submittedCount, bars: 4, tone: "accent" },
              { label: "Passed", value: stats.passedCount, bars: 4, tone: "dark" },
            ]}
          />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Panel className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">Exams</h2>
              <Link href="/admin/company/exams" className="text-xs font-bold text-ink-muted hover:text-ink">
                See all
              </Link>
            </div>
            {exams.length === 0 ? (
              <div className="py-8 text-center text-sm font-medium text-ink-muted">No exams assigned yet.</div>
            ) : (
              <div className="space-y-2">
                {exams.slice(0, 5).map((exam) => (
                  <Link
                    key={exam.id}
                    href={`/admin/exams/${exam.id}`}
                    className="flex items-center justify-between rounded-2xl border border-border bg-surface-subtle px-4 py-3 hover:border-border-strong"
                  >
                    <div>
                      <div className="text-sm font-bold text-ink">{exam.title}</div>
                      <div className="font-mono text-xs text-ink-muted">
                        {exam.submittedCount} submitted / {exam.passedCount} passed
                      </div>
                    </div>
                    <Badge tone={exam.status === "live" ? "live" : "neutral"}>{exam.status}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>

      <DataTable
        headers={["Candidate", "Exam", "Score", "Outcome", "Submitted"]}
        empty="No submitted exams yet."
        rows={results.map((r) => [
          r.candidateName,
          r.examTitle,
          <span key={`${r.sessionId}-s`} className="font-mono text-xs font-bold">
            {r.earnedPoints ?? 0} / {r.maxPoints}
          </span>,
          <Badge key={`${r.sessionId}-o`} tone={r.passed ? "live" : "danger"}>
            {r.passed ? "Passed" : "Failed"}
          </Badge>,
          <span key={`${r.sessionId}-t`} className="font-mono text-xs text-ink-muted">
            {r.submittedAt ? new Date(r.submittedAt).toLocaleString() : "-"}
          </span>,
        ])}
      />

      {data?.company ? <CompanyCandidatesPanel companySlug={slug} companyName={companyName} /> : null}
    </AdminShell>
  );
}
