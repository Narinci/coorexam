"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronUp, FileSpreadsheet, Palette, TrendingUp } from "lucide-react";
import {
  Badge,
  Button,
  Field,
  Input,
  LollipopChart,
  PageHeader,
  Panel,
  SegmentedProgress,
  StatStrip,
} from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

const passRatePoints = [
  { label: "Mon", shortLabel: "M", value: 68, displayValue: "68%" },
  { label: "Tue", shortLabel: "T", value: 74, displayValue: "74%" },
  { label: "Wed", shortLabel: "W", value: 89, displayValue: "89%" },
  { label: "Thu", shortLabel: "T", value: 77, displayValue: "77%" },
  { label: "Fri", shortLabel: "F", value: 83, displayValue: "83%" },
  { label: "Sat", shortLabel: "S", value: 71, displayValue: "71%" },
  { label: "Sun", shortLabel: "S", value: 79, displayValue: "79%" },
];

const recentExams = [
  {
    id: "exam-backend-2026",
    title: "Backend Engineering Certification",
    status: "Live" as const,
    window: "14:00 - 16:00 UTC",
    duration: "60 min",
    candidates: 48,
    passRate: "81%",
    summary: "Shuffled questions and options, fullscreen kiosk lock active, results hidden until manual grading completes.",
  },
  {
    id: "exam-security-101",
    title: "Information Security Fundamentals",
    status: "Scheduled" as const,
    window: "Tomorrow 10:00 - 12:00 UTC",
    duration: "45 min",
    candidates: 32,
    passRate: "Pending",
    summary: "Multiple-choice and open-text questions covering multi-tenant access boundaries and incident response.",
  },
  {
    id: "exam-data-2026",
    title: "SQL & Data Reliability Assessment",
    status: "Closed" as const,
    window: "Dec 18 · 09:00 - 11:00 UTC",
    duration: "60 min",
    candidates: 64,
    passRate: "76%",
    summary: "Completed cohort. 49 of 64 candidates passed above the 65-point threshold.",
  },
];

const swatches = ["#f05a1a", "#2563eb", "#059669", "#7c3aed", "#14181f"];

export default function CompanyDashboardPage() {
  const [expanded, setExpanded] = useState<string>("exam-backend-2026");
  const [accentColor, setAccentColor] = useState("#f05a1a");
  const [companyName, setCompanyName] = useState("Narinci Academy");
  const [slug, setSlug] = useState("narinci-academy");

  return (
    <AdminShell section="company" brandTitle={companyName} accentColor={accentColor}>
      <PageHeader
        title={`${companyName} overview`}
        description="Candidate performance, active exam windows, and organization branding."
        actions={
          <Link href={`/login/${slug}`}>
            <Button variant="secondary" size="sm">Preview branded login</Button>
          </Link>
        }
      />

      <StatStrip
        items={[
          { label: "Total candidates", value: 144, detail: "+18 this month" },
          { label: "Pass rate", value: "81.4%", detail: "+6.2% vs last cohort" },
          { label: "Passed candidates", value: 117, detail: "27 below threshold" },
          { label: "Active exams", value: 3, detail: "1 live right now" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <LollipopChart
            title="Pass Rate Tracker"
            subtitle="Track weekly candidate pass rates across all company assessments and click any day to inspect."
            headline="+14%"
            headlineNote="This week's pass rate is higher than last week's cohort average."
            icon={<TrendingUp className="h-5 w-5" />}
            points={passRatePoints}
            rightSlot={<Badge tone="neutral">This week</Badge>}
          />

          <SegmentedProgress
            title="Candidate Progress"
            rightLabel="Current cohort"
            segments={[
              { label: "Enrolled", value: 144, bars: 12, tone: "muted" },
              { label: "Completed", value: 128, bars: 10, tone: "accent" },
              { label: "Passed", value: 117, bars: 9, tone: "dark" },
            ]}
          />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Panel className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">Company Exams</h2>
              <Link href="/admin/company/exams" className="text-xs font-bold text-ink-muted hover:text-ink">
                See all exams
              </Link>
            </div>

            <div className="divide-y divide-border">
              {recentExams.map((exam) => {
                const open = expanded === exam.id;
                return (
                  <div key={exam.id} className="py-4 first:pt-1 last:pb-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-canvas text-ink">
                          <FileSpreadsheet className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-ink">{exam.title}</span>
                            <Badge tone={exam.status === "Live" ? "dark" : exam.status === "Scheduled" ? "accent" : "neutral"}>
                              {exam.status}
                            </Badge>
                          </div>
                          <div className="mt-1 font-mono text-xs text-ink-muted">
                            {exam.duration} / {exam.candidates} candidates
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpanded(open ? "" : exam.id)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-canvas text-ink-muted hover:text-ink cursor-pointer"
                      >
                        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                    </div>

                    {open ? (
                      <div className="mt-3 space-y-3 pl-13">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge tone="neutral">{exam.window}</Badge>
                          <Badge tone="live">Pass: {exam.passRate}</Badge>
                        </div>
                        <p className="text-xs font-medium leading-relaxed text-ink-muted">{exam.summary}</p>
                        <Link href={`/admin/exams/${exam.id}`}>
                          <Button size="sm" variant="dark">Open exam details</Button>
                        </Link>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel className="space-y-4">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-accent" />
              <h2 className="text-base font-bold text-ink">Dashboard & Login Branding</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Company name">
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
              </Field>
              <Field label="Login slug">
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
              </Field>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-bold text-ink">Brand accent color</div>
              <div className="flex items-center gap-2">
                {swatches.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAccentColor(hex)}
                    className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                      accentColor === hex ? "border-ink scale-110" : "border-transparent"
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select accent color ${hex}`}
                  />
                ))}
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </AdminShell>
  );
}
