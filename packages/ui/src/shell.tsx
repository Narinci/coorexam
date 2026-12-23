import type { ReactNode } from "react";
import { cn } from "./utils";

export interface NavLinkItem {
  href: string;
  label: string;
  active?: boolean;
  icon?: ReactNode;
}

export function BrandMark({ logoSrc, subtitle }: { logoSrc: string; subtitle?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src={logoSrc} alt="Narinci" className="h-8 w-8 object-contain" />
      <div className="leading-none">
        <div className="text-base font-bold tracking-[-0.03em] text-ink">Core Exam</div>
        <div className="mt-0.5 text-[11px] font-bold text-ink-muted">{subtitle ?? "by Narinci"}</div>
      </div>
    </div>
  );
}

export function AppShell({
  logoSrc,
  roleLabel,
  nav,
  footer,
  renderLink,
  children,
}: {
  logoSrc: string;
  roleLabel: string;
  nav: NavLinkItem[];
  footer?: ReactNode;
  renderLink: (item: NavLinkItem, className: string) => ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-surface text-ink">
      <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-surface-subtle">
        <div className="border-b border-border px-5 py-5">
          <BrandMark logoSrc={logoSrc} subtitle={roleLabel} />
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {nav.map((item) => {
            const cls = cn(
              "flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-bold transition-colors",
              item.active ? "bg-surface text-ink border border-border" : "text-ink-muted hover:bg-surface/70 hover:text-ink",
            );
            return <div key={item.href}>{renderLink(item, cls)}</div>;
          })}
        </nav>
        {footer ? <div className="border-t border-border p-4">{footer}</div> : null}
      </aside>
      <main className="flex-1 overflow-y-auto px-6 py-8 lg:px-10">
        <div className="mx-auto max-w-6xl space-y-8">{children}</div>
      </main>
    </div>
  );
}
