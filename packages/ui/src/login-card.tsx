"use client";

import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "./button";
import { Field, Input } from "./input";
import { BrandMark } from "./shell";

export function LoginCard({
  logoSrc,
  brandTitle = "Coorexam",
  headline = "Coorexam",
  description = "Cooperative examination and assessment platform.",
  emailLabel = "Work email",
  emailPlaceholder = "name@organization.com",
  passwordLabel = "Password",
  passwordPlaceholder = "Enter your password",
  submitLabel = "Sign in",
  submitting = false,
  error = null,
  statusBadge,
  onSubmit,
}: {
  logoSrc: string;
  brandTitle?: string;
  headline?: string;
  description?: string;
  emailLabel?: string;
  emailPlaceholder?: string;
  passwordLabel?: string;
  passwordPlaceholder?: string;
  submitLabel?: string;
  submitting?: boolean;
  error?: string | null;
  statusBadge?: ReactNode;
  onSubmit: (email: string, password: string) => void | Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [capsLock, setCapsLock] = useState(false);

  function checkCaps(event: KeyboardEvent<HTMLInputElement>) {
    setCapsLock(event.getModifierState("CapsLock"));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void onSubmit(email, password);
  }

  return (
    <div className="page-transition flex min-h-screen items-center justify-center bg-canvas p-4 lg:p-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-border/70 bg-surface shadow-[var(--shadow-card)] lg:grid-cols-12">
        <section className="flex flex-col justify-between bg-surface-subtle p-8 lg:col-span-5 lg:p-10">
          <div className="flex items-center justify-between gap-3">
            <BrandMark logoSrc={logoSrc} title={brandTitle} />
            {statusBadge}
          </div>
          <div className="my-12 space-y-4">
            <h1 className="text-4xl font-bold leading-[1.06] tracking-[-0.04em] text-ink">{headline}</h1>
            <p className="text-sm font-medium leading-relaxed text-ink-muted">{description}</p>
          </div>
          <div />
        </section>

        <section className="flex items-center justify-center bg-surface p-8 lg:col-span-7 lg:p-12">
          <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-6">
            <h2 className="text-2xl font-bold tracking-[-0.03em] text-ink">Sign in</h2>

            <div className="space-y-4">
              <Field label={emailLabel}>
                <Input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder={emailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>

              <Field label={passwordLabel}>
                <Input
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder={passwordPlaceholder}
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
              {submitting ? "Signing in..." : submitLabel}
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
