import { Badge, DataTable, PageHeader, StatStrip } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

const questionDifficulty = [
  { id: "Q-01", prompt: "PostgreSQL partial unique index behavior", correctRate: "88%", level: "Easy" },
  { id: "Q-02", prompt: "Idempotent offline sync conflict resolution", correctRate: "54%", level: "Medium" },
  { id: "Q-03", prompt: "Design a multi-tenant RBAC boundary", correctRate: "31%", level: "Hard" },
];

export default function CompanyStatsPage() {
  return (
    <AdminShell section="company">
      <PageHeader
        title="Analytics"
        description="Organization-wide pass rates, score distributions, and question difficulty."
      />

      <StatStrip
        items={[
          { label: "Average score", value: "74.2%", detail: "Last 30 days" },
          { label: "Pass rate", value: "81.0%", detail: "Above 60% threshold" },
          { label: "Completed sessions", value: 142, detail: "99.3% synced cleanly" },
          { label: "Avg completion time", value: "52m", detail: "Of 90m limit" },
        ]}
      />

      <DataTable
        headers={["Code", "Question", "Correct rate", "Difficulty"]}
        empty="No analytics data available yet."
        rows={questionDifficulty.map((row) => [
          <span key={row.id} className="font-mono text-xs">{row.id}</span>,
          row.prompt,
          <span key={`${row.id}-r`} className="font-mono text-xs font-bold">{row.correctRate}</span>,
          <Badge key={`${row.id}-l`} tone={row.level === "Hard" ? "danger" : row.level === "Medium" ? "warn" : "live"}>
            {row.level}
          </Badge>,
        ])}
      />
    </AdminShell>
  );
}
