import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { cn } from "./utils";

export interface NavLinkItem {
  href: string;
  label: string;
  active?: boolean;
  icon?: ReactNode;
}

export function BrandMark({
  logoSrc,
  title = "Coorexam",
  subtitle = "by Narinci",
}: {
  logoSrc: string;
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <img src={logoSrc} alt={title} className="h-8 w-8 rounded-xl object-contain" />
      <div className="leading-none">
        <div className="text-base font-bold tracking-[-0.03em] text-ink">{title}</div>
        <div className="mt-0.5 text-[11px] font-bold text-ink-muted">{subtitle}</div>
      </div>
    </div>
  );
}

export function AppShell({
  logoSrc,
  brandTitle,
  roleLabel,
  accentColor,
  nav,
  footer,
  topRight,
  renderLink,
  children,
}: {
  logoSrc: string;
  brandTitle?: string;
  roleLabel: string;
  accentColor?: string;
  nav: NavLinkItem[];
  footer?: ReactNode;
  topRight?: ReactNode;
  renderLink: (item: NavLinkItem, className: string) => ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className="flex h-screen overflow-hidden bg-canvas text-ink"
      style={accentColor ? ({ "--accent": accentColor } as React.CSSProperties) : undefined}
    >
      <aside className="flex h-screen w-64 shrink-0 flex-col p-4">
        <div className="flex flex-1 flex-col overflow-y-auto rounded-[var(--radius-lg)] border border-border/70 bg-surface p-4 shadow-[var(--shadow-card)]">
          <div className="px-2 pb-5 pt-1">
            <BrandMark logoSrc={logoSrc} title={brandTitle} subtitle={roleLabel} />
          </div>
          <nav className="flex-1 space-y-1">
            {nav.map((item) => {
              const cls = cn(
                "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-bold transition-colors",
                item.active ? "bg-ink text-white" : "text-ink-muted hover:bg-canvas hover:text-ink",
              );
              return <div key={item.href}>{renderLink(item, cls)}</div>;
            })}
          </nav>
          {footer ? <div className="mt-4 border-t border-border pt-4">{footer}</div> : null}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between gap-4 px-6 pb-2 pt-5 lg:px-8">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              placeholder="Search exams, candidates, organizations..."
              className="h-10 w-full rounded-full border border-border/70 bg-surface pl-10 pr-4 text-sm font-medium text-ink shadow-[var(--shadow-card)] placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
            />
          </div>
          {topRight ? <div className="flex items-center gap-2.5">{topRight}</div> : null}
        </header>

        <main className="flex-1 overflow-y-auto scroll-smooth px-6 py-5 lg:px-8">
          <div className="mx-auto max-w-6xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
