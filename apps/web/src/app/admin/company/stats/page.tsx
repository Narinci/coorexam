import { BarChart3 } from "lucide-react";
import { Badge, DataTable, LollipopChart, PageHeader, SegmentedProgress, StatStrip } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

const scoreTrend = [
  { label: "Q1", shortLabel: "1", value: 71, displayValue: "71 pts" },
  { label: "Q2", shortLabel: "2", value: 76, displayValue: "76 pts" },
  { label: "Q3", shortLabel: "3", value: 84, displayValue: "84 pts" },
  { label: "Q4", shortLabel: "4", value: 79, displayValue: "79 pts" },
  { label: "Q5", shortLabel: "5", value: 88, displayValue: "88 pts" },
  { label: "Q6", shortLabel: "6", value: 82, displayValue: "82 pts" },
];

const questionDifficulty = [
  { id: "Q-01", category: "Databases", prompt: "PostgreSQL partial unique index behavior", correctRate: "88%", avgTime: "1m 42s", level: "Easy" },
  { id: "Q-02", category: "Sync", prompt: "Idempotent offline sync conflict resolution", correctRate: "54%", avgTime: "3m 15s", level: "Medium" },
  { id: "Q-03", category: "Security", prompt: "Design a multi-tenant RBAC boundary", correctRate: "31%", avgTime: "6m 40s", level: "Hard" },
];

export default function CompanyStatsPage() {
  return (
    <AdminShell section="company">
      <PageHeader
        title="Detailed statistics"
        description="Company-wide score distributions, completion metrics, focus-violation rates, and question difficulty."
      />

      <StatStrip
        items={[
          { label: "Average score", value: "79.4%", detail: "Across 144 sessions" },
          { label: "Pass rate", value: "81.4%", detail: "117 passed / 27 failed" },
          { label: "Median duration", value: "48m", detail: "Of 60m exam limit" },
          { label: "Focus violations", value: 4, detail: "Alt+Tab attempts logged" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LollipopChart
            title="Cohort Score Progression"
            subtitle="Average candidate score per exam batch across the organization."
            headline="88 pts"
            headlineNote="Peak cohort average achieved in Batch 5."
            icon={<BarChart3 className="h-5 w-5" />}
            points={scoreTrend}
          />
        </div>
        <div className="lg:col-span-5">
          <SegmentedProgress
            title="Outcome Breakdown"
            rightLabel="All completed exams"
            segments={[
              { label: "Submitted", value: 128, bars: 12, tone: "muted" },
              { label: "Passed", value: 117, bars: 10, tone: "accent" },
              { label: "Distinction", value: 41, bars: 6, tone: "dark" },
            ]}
          />
        </div>
      </div>

      <DataTable
        headers={["Code", "Category", "Question", "Correct rate", "Avg time", "Difficulty"]}
        empty="No analytics data available yet."
        rows={questionDifficulty.map((row) => [
          <span key={row.id} className="font-mono text-xs">{row.id}</span>,
          <Badge key={`${row.id}-c`} tone="neutral">{row.category}</Badge>,
          row.prompt,
          <span key={`${row.id}-r`} className="font-mono text-xs font-bold">{row.correctRate}</span>,
          <span key={`${row.id}-t`} className="font-mono text-xs text-ink-muted">{row.avgTime}</span>,
          <Badge key={`${row.id}-l`} tone={row.level === "Hard" ? "danger" : row.level === "Medium" ? "warn" : "live"}>
            {row.level}
          </Badge>,
        ])}
      />
    </AdminShell>
  );
}
