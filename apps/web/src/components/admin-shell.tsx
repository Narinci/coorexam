"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import {
  BarChart3,
  Building2,
  FilePlus2,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  ScrollText,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { AppShell, Badge, Button, type NavLinkItem } from "@coreexam/ui";

export type PortalSection = "super" | "system" | "company";

const ROLE_STORAGE_KEY = "coorexam_portal_section";

const navBySection: Record<PortalSection, Array<{ href: string; label: string; icon: ReactNode }>> = {
  super: [
    { href: "/admin/super", label: "Companies", icon: <Building2 className="h-4 w-4" /> },
    { href: "/admin/exams/new", label: "Create exam", icon: <FilePlus2 className="h-4 w-4" /> },
    { href: "/admin/system/users", label: "Administrators", icon: <Users className="h-4 w-4" /> },
    { href: "/admin/system/logs", label: "Security logs", icon: <ScrollText className="h-4 w-4" /> },
    { href: "/admin/system/trash", label: "Trash bin", icon: <Trash2 className="h-4 w-4" /> },
  ],
  system: [
    { href: "/admin/system", label: "Overview", icon: <ShieldCheck className="h-4 w-4" /> },
    { href: "/admin/exams/new", label: "Create exam", icon: <FilePlus2 className="h-4 w-4" /> },
    { href: "/admin/system/users", label: "Users", icon: <Users className="h-4 w-4" /> },
    { href: "/admin/system/logs", label: "Security logs", icon: <ScrollText className="h-4 w-4" /> },
    { href: "/admin/system/trash", label: "Trash bin", icon: <Trash2 className="h-4 w-4" /> },
  ],
  company: [
    { href: "/admin/company", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: "/admin/company/stats", label: "Statistics", icon: <BarChart3 className="h-4 w-4" /> },
    { href: "/admin/company/exams", label: "Exams", icon: <FileSpreadsheet className="h-4 w-4" /> },
  ],
};

const labels: Record<PortalSection, string> = {
  super: "Super Admin",
  system: "System Admin",
  company: "Company Manager",
};

function isSharedAdminRoute(pathname: string): boolean {
  return (
    pathname === "/admin/exams/new" ||
    pathname.startsWith("/admin/system/users") ||
    pathname.startsWith("/admin/system/logs") ||
    pathname.startsWith("/admin/system/trash")
  );
}

function subscribeStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function readStoredSection(): PortalSection | null {
  const value = window.sessionStorage.getItem(ROLE_STORAGE_KEY);
  return value === "super" || value === "system" || value === "company" ? value : null;
}

export function AdminShell({
  section,
  brandTitle,
  accentColor,
  children,
}: {
  section: PortalSection;
  brandTitle?: string;
  accentColor?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const storedSection = useSyncExternalStore(subscribeStorage, readStoredSection, () => null);

  const activeSection: PortalSection =
    isSharedAdminRoute(pathname) && (storedSection === "super" || storedSection === "system")
      ? storedSection
      : section;

  useEffect(() => {
    if (!isSharedAdminRoute(pathname)) {
      window.sessionStorage.setItem(ROLE_STORAGE_KEY, section);
    }
  }, [pathname, section]);

  const nav: NavLinkItem[] = navBySection[activeSection].map((item) => ({
    ...item,
    active: pathname === item.href,
  }));

  async function signOut() {
    window.sessionStorage.removeItem(ROLE_STORAGE_KEY);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <AppShell
      logoSrc="/narinci-logo.png"
      brandTitle={brandTitle ?? "Coorexam"}
      roleLabel={labels[activeSection]}
      accentColor={accentColor}
      nav={nav}
      topRight={
        <Badge tone={activeSection === "super" ? "accent" : "dark"}>{labels[activeSection]}</Badge>
      }
      renderLink={(item, className) => (
        <Link href={item.href} className={className}>
          {item.icon}
          <span>{item.label}</span>
        </Link>
      )}
      footer={
        <Button variant="ghost" size="sm" className="w-full justify-start text-ink-muted" onClick={signOut}>
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      }
    >
      <div key={pathname} className="page-transition space-y-6">
        {children}
      </div>
    </AppShell>
  );
}
