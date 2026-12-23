"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Building2, FileSpreadsheet, LogOut, ShieldCheck, Trash2, Users } from "lucide-react";
import { AppShell, Button, type NavLinkItem } from "@coreexam/ui";
import type { ReactNode } from "react";

type PortalSection = "super" | "system" | "company";

const navBySection: Record<PortalSection, Array<{ href: string; label: string; icon: ReactNode }>> = {
  super: [
    { href: "/admin/super", label: "Organizations", icon: <Building2 className="h-4 w-4" /> },
    { href: "/admin/system/users", label: "Administrators", icon: <Users className="h-4 w-4" /> },
    { href: "/admin/system/trash", label: "Trash Bin", icon: <Trash2 className="h-4 w-4" /> },
  ],
  system: [
    { href: "/admin/system", label: "Overview", icon: <ShieldCheck className="h-4 w-4" /> },
    { href: "/admin/system/users", label: "Administrators", icon: <Users className="h-4 w-4" /> },
    { href: "/admin/system/trash", label: "Trash Bin", icon: <Trash2 className="h-4 w-4" /> },
  ],
  company: [
    { href: "/admin/company", label: "Exams", icon: <FileSpreadsheet className="h-4 w-4" /> },
    { href: "/admin/company/stats", label: "Analytics", icon: <BarChart3 className="h-4 w-4" /> },
  ],
};

const labels: Record<PortalSection, string> = {
  super: "Super Admin",
  system: "System Admin",
  company: "Corporate Admin",
};

export function AdminShell({ section, children }: { section: PortalSection; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const nav: NavLinkItem[] = navBySection[section].map((item) => ({
    ...item,
    active: pathname === item.href,
  }));

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <AppShell
      logoSrc="/narinci-logo.png"
      roleLabel={labels[section]}
      nav={nav}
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
      {children}
    </AppShell>
  );
}
