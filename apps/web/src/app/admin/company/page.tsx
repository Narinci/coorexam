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
  Select,
  StatStrip,
} from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";
import { CompanyCandidatesPanel } from "@/components/company-candidates";
import { COMPANIES, getCompanyBySlug, getExamsForCompany } from "@/lib/companies";

const passRatePoints = [
  { label: "Mon", shortLabel: "M", value: 68, displayValue: "68%" },
  { label: "Tue", shortLabel: "T", value: 74, displayValue: "74%" },
  { label: "Wed", shortLabel: "W", value: 89, displayValue: "89%" },
  { label: "Thu", shortLabel: "T", value: 77, displayValue: "77%" },
  { label: "Fri", shortLabel: "F", value: 83, displayValue: "83%" },
  { label: "Sat", shortLabel: "S", value: 71, displayValue: "71%" },
  { label: "Sun", shortLabel: "S", value: 79, displayValue: "79%" },
];

const swatches = ["#f05a1a", "#2563eb", "#059669", "#7c3aed", "#14181f"];

export default function CompanyDashboardPage() {
  const [companySlug, setCompanySlug] = useState(COMPANIES[0].slug);
  const company = getCompanyBySlug(companySlug);
  const exams = getExamsForCompany(company.slug);

  const [expanded, setExpanded] = useState<string>(exams[0]?.id ?? "");
  const [accentOverride, setAccentOverride] = useState<string | null>(null);
  const accentColor = accentOverride ?? company.accentColor;

  const totalEnrolled = exams.reduce((s, e) => s + e.enrolled, 0);
  const totalPassed = exams.reduce((s, e) => s + e.passed, 0);

  return (
    <AdminShell section="company" brandTitle={company.name} accentColor={accentColor}>
      <PageHeader
        title={company.name}
        actions={
          <>
            <Select
              aria-label="Active company"
              className="w-48 rounded-full"
              value={companySlug}
              onChange={(e) => {
                setCompanySlug(e.target.value);
                setAccentOverride(null);
                const nextExams = getExamsForCompany(e.target.value);
                setExpanded(nextExams[0]?.id ?? "");
              }}
            >
              {COMPANIES.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </Select>
            <Link href={`/login/${company.slug}`}>
              <Button variant="secondary" size="sm">Branded login</Button>
            </Link>
          </>
        }
      />

      <StatStrip
        items={[
          { label: "Candidates", value: company.candidates },
          { label: "Pass rate", value: company.passRate },
          { label: "Passed", value: totalPassed },
          { label: "Exams", value: exams.length },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <LollipopChart
            title="Pass Rate"
            subtitle="Weekly average"
            headline={company.passRate}
            headlineNote={company.name}
            icon={<TrendingUp className="h-5 w-5" />}
            points={passRatePoints}
          />

          <SegmentedProgress
            title="Candidate Progress"
            segments={[
              { label: "Enrolled", value: totalEnrolled, bars: 12, tone: "muted" },
              { label: "Completed", value: totalEnrolled, bars: 10, tone: "accent" },
              { label: "Passed", value: totalPassed, bars: 9, tone: "dark" },
            ]}
          />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Panel className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">Exams</h2>
              <Link href={`/admin/company/exams?company=${company.slug}`} className="text-xs font-bold text-ink-muted hover:text-ink">
                See all
              </Link>
            </div>

            <div className="divide-y divide-border">
              {exams.map((exam) => {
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
                            {exam.duration} / {exam.enrolled} candidates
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
                          <Badge tone="live">{exam.passed} passed</Badge>
                        </div>
                        <Link href={`/admin/exams/${exam.id}`}>
                          <Button size="sm" variant="dark">Open exam</Button>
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
              <h2 className="text-base font-bold text-ink">Branding</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Company">
                <Input readOnly value={company.name} />
              </Field>
              <Field label="Login slug">
                <Input readOnly value={company.slug} />
              </Field>
            </div>
            <div className="flex items-center gap-2">
              {swatches.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAccentOverride(hex)}
                  className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                    accentColor === hex ? "border-ink scale-110" : "border-transparent"
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select accent color ${hex}`}
                />
              ))}
            </div>
          </Panel>
        </div>
      </div>

      <CompanyCandidatesPanel companySlug={company.slug} companyName={company.name} />
    </AdminShell>
  );
}
