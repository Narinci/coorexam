"use client";

import Link from "next/link";
import { useState, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { BrandMark, Button, Field, Input } from "@coreexam/ui";

const brandPresets: Record<string, { name: string; accent: string; headline: string; message: string }> = {
  "narinci-academy": {
    name: "Narinci Academy",
    accent: "#f05a1a",
    headline: "Narinci Academy Assessment Portal",
    message: "Sign in with your organization manager credentials to monitor live exams and candidate analytics.",
  },
  "caspian-tech": {
    name: "Caspian Tech Corp",
    accent: "#2563eb",
    headline: "Caspian Tech Examination Hub",
    message: "Dedicated corporate portal for engineering assessments, grading, and certification tracking.",
  },
};

export function LoginForm({ organizationSlug }: { organizationSlug?: string }) {
  const router = useRouter();
  const preset = organizationSlug ? brandPresets[organizationSlug] : undefined;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function checkCaps(event: KeyboardEvent<HTMLInputElement>) {
    setCapsLock(event.getModifierState("CapsLock"));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, organizationSlug }),
      });
      const data = (await response.json()) as { redirectTo?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Sign in failed");
        return;
      }
      router.push(data.redirectTo ?? "/admin/company");
    } catch {
      setError("Could not reach the server");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center bg-canvas p-4 lg:p-8"
      style={preset ? ({ "--accent": preset.accent } as CSSProperties) : undefined}
    >
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-border/70 bg-surface shadow-[var(--shadow-card)] lg:grid-cols-12">
        <section className="flex flex-col justify-between bg-surface-subtle p-8 lg:col-span-5 lg:p-10">
          <BrandMark
            logoSrc="/narinci-logo.png"
            title={preset ? preset.name : "Coorexam"}
            subtitle={preset ? "Powered by Narinci" : "by Narinci"}
          />
          <div className="my-12 space-y-4">
            <h1 className="text-4xl font-bold leading-[1.06] tracking-[-0.04em] text-ink">
              {preset
                ? preset.headline
                : organizationSlug
                  ? `Sign in to ${organizationSlug}`
                  : "Cooperative exams built for high-stakes clarity."}
            </h1>
            <p className="text-sm font-medium leading-relaxed text-ink-muted">
              {preset
                ? preset.message
                : "One workspace for organizations, question banks, live sessions, manual grading, and detailed analytics."}
            </p>
          </div>
          <div className="text-xs font-bold text-ink-muted">Coorexam by Narinci</div>
        </section>

        <section className="flex items-center justify-center bg-surface p-8 lg:col-span-7 lg:p-12">
          <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-6">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold tracking-[-0.03em] text-ink">Sign in</h2>
              <p className="text-sm font-medium text-ink-muted">
                Enter your administrator credentials to open your portal.
              </p>
            </div>

            <div className="space-y-4">
              <Field label="Work email">
                <Input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="admin@organization.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>

              <Field label="Password">
                <Input
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={checkCaps}
                  onKeyDown={checkCaps}
                />
              </Field>
            </div>

            {capsLock ? (
              <div className="flex items-center gap-2 rounded-2xl border border-status-warn/30 bg-status-warn-bg px-3.5 py-2.5 text-xs font-bold text-status-warn">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Caps Lock is on</span>
              </div>
            ) : null}

            {error ? (
              <div className="rounded-2xl border border-status-danger/30 bg-status-danger-bg px-3.5 py-2.5 text-xs font-bold text-status-danger">
                {error}
              </div>
            ) : null}

            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
            </Button>

            <div className="border-t border-border pt-5">
              <div className="mb-2.5 text-xs font-bold text-ink-muted">UI preview portals</div>
              <div className="grid grid-cols-3 gap-2">
                <Link href="/admin/super">
                  <Button variant="secondary" size="sm" className="w-full">Super</Button>
                </Link>
                <Link href="/admin/system">
                  <Button variant="secondary" size="sm" className="w-full">System</Button>
                </Link>
                <Link href="/admin/company">
                  <Button variant="secondary" size="sm" className="w-full">Company</Button>
                </Link>
              </div>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
