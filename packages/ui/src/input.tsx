import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "./utils";

const baseField =
  "w-full rounded-2xl border border-border bg-surface-subtle/70 px-3.5 text-sm font-medium text-ink transition-colors placeholder:text-ink-muted/70 focus:border-accent focus:bg-surface focus:outline-none disabled:opacity-50";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(baseField, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(baseField, "min-h-24 py-2.5", className)} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(baseField, "h-10 pr-8", className)} {...props} />;
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-bold text-ink">{label}</span>
      {children}
      {error ? (
        <span className="text-xs font-semibold text-status-danger">{error}</span>
      ) : hint ? (
        <span className="text-xs font-medium text-ink-muted">{hint}</span>
      ) : null}
    </label>
  );
}
