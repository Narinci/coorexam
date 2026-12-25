"use client";

import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "./button";
import { Field, Input } from "./input";

export function LoginCard({
  logoSrc,
  backgroundImageSrc = "/login-bg.jpeg",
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
  backgroundImageSrc?: string;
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
      <div className="grid min-h-[500px] w-full max-w-5xl overflow-hidden rounded-[28px] border border-border/70 bg-surface shadow-[var(--shadow-card)] lg:min-h-[560px] lg:grid-cols-12">
        <section className="relative flex min-h-[240px] flex-col justify-between overflow-hidden bg-ink p-8 text-white lg:col-span-5 lg:min-h-0 lg:p-10">
          {backgroundImageSrc ? (
            <>
              <img
                src={backgroundImageSrc}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#14181f]/80 via-[#14181f]/55 to-[#14181f]/85" />
            </>
          ) : null}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur-md">
              <img src={logoSrc} alt={brandTitle} className="h-6 w-6 shrink-0 rounded-lg object-contain" />
              <span className="truncate text-sm font-bold tracking-[-0.02em] text-white">{brandTitle}</span>
            </div>
            {statusBadge}
          </div>
          <div className="relative z-10 my-12 space-y-4">
            <h1 className="text-4xl font-extrabold leading-[1.06] tracking-[-0.04em] text-white">{headline}</h1>
            <p className="text-sm font-medium leading-relaxed text-white/80">{description}</p>
          </div>
          <div className="relative z-10" />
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
