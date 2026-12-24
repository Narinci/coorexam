"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Menu, Search, X } from "lucide-react";
import { cn } from "./utils";

export interface NavLinkItem {
  href: string;
  label: string;
  active?: boolean;
  icon?: ReactNode;
}

export interface ShellUser {
  fullName: string;
  email?: string;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function BrandMark({
  logoSrc,
  title = "Coorexam",
  subtitle,
}: {
  logoSrc: string;
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <img src={logoSrc} alt={title} className="h-8 w-8 shrink-0 rounded-xl object-contain" />
      <div className="min-w-0 leading-none">
        <div className="truncate text-base font-bold tracking-[-0.03em] text-ink">{title}</div>
        {subtitle ? <div className="mt-0.5 truncate text-[11px] font-bold text-ink-muted">{subtitle}</div> : null}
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
  user,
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
  user?: ShellUser | null;
  footer?: ReactNode;
  topRight?: ReactNode;
  renderLink: (item: NavLinkItem, className: string) => ReactNode;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col rounded-[var(--radius-lg)] border border-border/70 bg-surface p-4 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-2 px-2 pb-5 pt-1">
        <BrandMark logoSrc={logoSrc} title={brandTitle} subtitle={roleLabel} />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-ink-muted hover:text-ink lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto">
        {nav.map((item) => {
          const cls = cn(
            "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-bold transition-colors",
            item.active ? "bg-ink text-white" : "text-ink-muted hover:bg-canvas hover:text-ink",
          );
          return (
            <div key={item.href} onClick={() => setMobileOpen(false)}>
              {renderLink(item, cls)}
            </div>
          );
        })}
      </nav>
      {user || footer ? (
        <div className="mt-4 space-y-2 border-t border-border pt-4">
          {user ? (
            <div className="flex items-center gap-2.5 rounded-2xl bg-surface-subtle px-3 py-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
                {getInitials(user.fullName)}
              </div>
              <div className="min-w-0 leading-tight">
                <div className="truncate text-xs font-bold text-ink">{user.fullName}</div>
                {user.email ? (
                  <div className="truncate text-[11px] font-medium text-ink-muted">{user.email}</div>
                ) : null}
              </div>
            </div>
          ) : null}
          {footer}
        </div>
      ) : null}
    </div>
  );

  return (
    <div
      className="flex h-screen overflow-hidden bg-canvas text-ink"
      style={accentColor ? ({ "--accent": accentColor } as CSSProperties) : undefined}
    >
      <aside className="hidden h-screen w-64 shrink-0 flex-col p-4 lg:flex">
        {sidebarContent}
      </aside>

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex bg-ink/40 p-3 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div className="h-full w-64 max-w-[80vw]" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between gap-3 px-4 pb-2 pt-4 sm:px-6 lg:px-8 lg:pt-5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/70 bg-surface text-ink shadow-[var(--shadow-card)] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="relative min-w-0 flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                placeholder="Search..."
                className="h-10 w-full rounded-full border border-border/70 bg-surface pl-10 pr-4 text-sm font-medium text-ink shadow-[var(--shadow-card)] placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          {topRight ? <div className="flex shrink-0 items-center gap-2">{topRight}</div> : null}
        </header>

        <main className="flex-1 overflow-y-auto scroll-smooth px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <div className="mx-auto max-w-6xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
