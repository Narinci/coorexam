"use client";

import Link from "next/link";
import { useState } from "react";
import { Palette, TrendingUp } from "lucide-react";
import {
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
import { CompanyCandidatesPanel } from "@/components/company-candidates";

const monthlyPassRate = [
  { label: "Jan", shortLabel: "Jan", value: 0, displayValue: "0%" },
  { label: "Feb", shortLabel: "Feb", value: 0, displayValue: "0%" },
  { label: "Mar", shortLabel: "Mar", value: 0, displayValue: "0%" },
  { label: "Apr", shortLabel: "Apr", value: 0, displayValue: "0%" },
  { label: "May", shortLabel: "May", value: 0, displayValue: "0%" },
  { label: "Jun", shortLabel: "Jun", value: 0, displayValue: "0%" },
  { label: "Jul", shortLabel: "Jul", value: 0, displayValue: "0%" },
  { label: "Aug", shortLabel: "Aug", value: 0, displayValue: "0%" },
  { label: "Sep", shortLabel: "Sep", value: 0, displayValue: "0%" },
  { label: "Oct", shortLabel: "Oct", value: 0, displayValue: "0%" },
  { label: "Nov", shortLabel: "Nov", value: 0, displayValue: "0%" },
  { label: "Dec", shortLabel: "Dec", value: 0, displayValue: "0%" },
];

const swatches = ["#f05a1a", "#2563eb", "#059669", "#7c3aed", "#14181f"];

export default function CompanyDashboardPage() {
  const [companyName, setCompanyName] = useState("My Company");
  const [slug, setSlug] = useState("company");
  const [accentColor, setAccentColor] = useState("#f05a1a");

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
          { label: "Candidates", value: 0 },
          { label: "Pass rate", value: "0%" },
          { label: "Passed", value: 0 },
          { label: "Exams", value: 0 },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <LollipopChart
            title="Pass Rate"
            subtitle="Monthly average"
            headline="0%"
            headlineNote={companyName}
            icon={<TrendingUp className="h-5 w-5" />}
            points={monthlyPassRate}
          />

          <SegmentedProgress
            title="Candidate Progress"
            segments={[
              { label: "Enrolled", value: 0, bars: 4, tone: "muted" },
              { label: "Completed", value: 0, bars: 4, tone: "accent" },
              { label: "Passed", value: 0, bars: 4, tone: "dark" },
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
            <div className="py-8 text-center text-sm font-medium text-ink-muted">No exams assigned yet.</div>
          </Panel>

          <Panel className="space-y-4">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-accent" />
              <h2 className="text-base font-bold text-ink">Branding</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Company">
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
              </Field>
              <Field label="Login slug">
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
              </Field>
            </div>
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
          </Panel>
        </div>
      </div>

      <CompanyCandidatesPanel companySlug={slug} companyName={companyName} />
    </AdminShell>
  );
}
