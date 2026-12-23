"use client";

import Link from "next/link";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { BrandMark, Button, Field, Input } from "@coreexam/ui";

export function LoginForm({ organizationSlug }: { organizationSlug?: string }) {
  const router = useRouter();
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
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      <section className="flex flex-col justify-between border-b border-border bg-surface-subtle p-8 lg:col-span-5 lg:border-r lg:border-b-0 lg:p-12">
        <BrandMark logoSrc="/narinci-logo.png" subtitle="by Narinci" />
        <div className="my-12 space-y-4">
          <h1 className="text-4xl font-bold leading-[1.05] tracking-[-0.04em] text-ink lg:text-5xl">
            {organizationSlug ? `Sign in to ${organizationSlug}` : "Run exams without losing a single answer."}
          </h1>
          <p className="max-w-md text-sm font-medium leading-relaxed text-ink-muted">
            One admin workspace for organizations, question banks, live sessions, manual grading, and analytics.
          </p>
        </div>
        <div className="text-xs font-bold text-ink-muted">
          Core Exam by Narinci
        </div>
      </section>

      <section className="flex items-center justify-center bg-surface p-8 lg:col-span-7 lg:p-12">
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-[-0.03em] text-ink">Admin sign in</h2>
            <p className="text-sm font-medium text-ink-muted">
              Enter your administrator credentials to open your workspace.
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
            <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-status-warn/30 bg-status-warn-bg px-3 py-2 text-xs font-bold text-status-warn">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Caps Lock is on</span>
            </div>
          ) : null}

          {error ? (
            <div className="rounded-[var(--radius-md)] border border-status-danger/30 bg-status-danger-bg px-3 py-2 text-xs font-bold text-status-danger">
              {error}
            </div>
          ) : null}

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? "Signing in..." : "Sign in"}
          </Button>

          <div className="border-t border-border pt-5">
            <div className="mb-2.5 text-xs font-bold text-ink-muted">UI preview shortcuts</div>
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
  );
}
