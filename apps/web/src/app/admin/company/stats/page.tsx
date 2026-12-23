import { BarChart3 } from "lucide-react";
import { DataTable, LollipopChart, PageHeader, SegmentedProgress, StatStrip } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

const emptyTrend = [
  { label: "B1", shortLabel: "1", value: 0, displayValue: "0" },
  { label: "B2", shortLabel: "2", value: 0, displayValue: "0" },
  { label: "B3", shortLabel: "3", value: 0, displayValue: "0" },
  { label: "B4", shortLabel: "4", value: 0, displayValue: "0" },
  { label: "B5", shortLabel: "5", value: 0, displayValue: "0" },
];

export default function CompanyStatsPage() {
  return (
    <AdminShell section="company">
      <PageHeader title="Statistics" />

      <StatStrip
        items={[
          { label: "Average score", value: "0%" },
          { label: "Pass rate", value: "0%" },
          { label: "Median duration", value: "0m" },
          { label: "Focus violations", value: 0 },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LollipopChart
            title="Score Progression"
            subtitle="Average score per exam"
            headline="0 pts"
            headlineNote="No completed exams yet"
            icon={<BarChart3 className="h-5 w-5" />}
            points={emptyTrend}
          />
        </div>
        <div className="lg:col-span-5">
          <SegmentedProgress
            title="Outcomes"
            segments={[
              { label: "Submitted", value: 0, bars: 4, tone: "muted" },
              { label: "Passed", value: 0, bars: 4, tone: "accent" },
              { label: "Distinction", value: 0, bars: 4, tone: "dark" },
            ]}
          />
        </div>
      </div>

      <DataTable
        headers={["Category", "Questions", "Attempts", "Wrong answers", "Accuracy"]}
        empty="No category performance data yet."
        rows={[]}
      />

      <DataTable
        headers={["Code", "Category", "Question", "Correct rate", "Avg time", "Difficulty"]}
        empty="No question analytics available yet."
        rows={[]}
      />
    </AdminShell>
  );
}
