"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoginCard } from "@coreexam/ui";

export function LoginForm({ organizationSlug }: { organizationSlug?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(email: string, password: string) {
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
    <LoginCard
      logoSrc="/narinci-logo.png"
      brandTitle={organizationSlug ?? "Coorexam"}
      headline={organizationSlug ? `Sign in to ${organizationSlug}` : "Coorexam"}
      emailPlaceholder="admin@organization.com"
      submitting={submitting}
      error={error}
      onSubmit={handleSubmit}
    />
  );
}
