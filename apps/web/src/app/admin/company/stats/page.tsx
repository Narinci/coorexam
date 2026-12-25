"use client";

import { useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";
import type { CategoryAnalytics } from "@coreexam/shared";
import { Badge, DataTable, LollipopChart, PageHeader, SegmentedProgress, StatStrip } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface OverviewResponse {
  stats: {
    submittedCount: number;
    passedCount: number;
    passRate: number;
    averageScorePct: number;
    totalViolations: number;
  };
  results: Array<{
    sessionId: string;
    examTitle: string;
    candidateName: string;
    email: string;
    earnedPoints: number | null;
    maxPoints: number;
    passed: boolean | null;
    focusViolations: number;
    submittedAt: string | null;
  }>;
  categoryStats: CategoryAnalytics[];
}

export default function CompanyStatsPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/company-overview")
      .then((res) => (res.ok ? (res.json() as Promise<OverviewResponse>) : null))
      .then((overview) => {
        if (active && overview) setData(overview);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const stats = data?.stats ?? {
    submittedCount: 0,
    passedCount: 0,
    passRate: 0,
    averageScorePct: 0,
    totalViolations: 0,
  };
  const results = data?.results ?? [];
  const categoryStats = data?.categoryStats ?? [];

  const trend = [
    { label: "Spring", shortLabel: "Spring", value: stats.averageScorePct, displayValue: `${stats.averageScorePct}%` },
    { label: "Summer", shortLabel: "Summer", value: 0, displayValue: "0%" },
    { label: "Autumn", shortLabel: "Autumn", value: 0, displayValue: "0%" },
    { label: "Winter", shortLabel: "Winter", value: 0, displayValue: "0%" },
  ];

  return (
    <AdminShell section="company">
      <PageHeader title="Statistics" />

      <StatStrip
        items={[
          { label: "Average score", value: `${stats.averageScorePct}%` },
          { label: "Pass rate", value: `${stats.passRate}%` },
          { label: "Submitted", value: stats.submittedCount },
          { label: "Focus violations", value: stats.totalViolations },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LollipopChart
            title="Score Progression"
            subtitle="Average score"
            headline={`${stats.averageScorePct}%`}
            headlineNote={`${stats.submittedCount} submitted`}
            icon={<BarChart3 className="h-5 w-5" />}
            points={trend}
          />
        </div>
        <div className="lg:col-span-5">
          <SegmentedProgress
            title="Outcomes"
            segments={[
              { label: "Submitted", value: stats.submittedCount, bars: 4, tone: "muted" },
              { label: "Passed", value: stats.passedCount, bars: 4, tone: "accent" },
              { label: "Failed", value: Math.max(0, stats.submittedCount - stats.passedCount), bars: 4, tone: "dark" },
            ]}
          />
        </div>
      </div>

      <DataTable
        headers={["Candidate", "Email", "Exam", "Score", "Outcome", "Submitted"]}
        empty="No submitted exams yet."
        rows={results.map((r) => [
          r.candidateName,
          <span key={`${r.sessionId}-e`} className="font-mono text-xs text-ink-muted">{r.email}</span>,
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

      <DataTable
        headers={["Category", "Questions", "Attempts", "Wrong answers", "Accuracy"]}
        empty="No category performance data yet."
        rows={categoryStats.map((c) => [
          c.categoryName,
          <span key={`${c.categoryId}-q`} className="font-mono text-xs">{c.questionCount}</span>,
          <span key={`${c.categoryId}-a`} className="font-mono text-xs">{c.totalAttempts}</span>,
          <span key={`${c.categoryId}-w`} className="font-mono text-xs">{c.wrongCount}</span>,
          <span key={`${c.categoryId}-p`} className="font-mono text-xs font-bold">{c.accuracyPercent}%</span>,
        ])}
      />
    </AdminShell>
  );
}
