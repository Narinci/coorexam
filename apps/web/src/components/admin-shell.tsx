"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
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
import type { Role } from "@coreexam/shared";
import { AppShell, Badge, Button, type NavLinkItem } from "@coreexam/ui";

export type PortalSection = "super" | "system" | "company";

const navBySection: Record<PortalSection, Array<{ href: string; label: string; icon: ReactNode }>> = {
  super: [
    { href: "/admin/super", label: "Companies", icon: <Building2 className="h-4 w-4" /> },
    { href: "/admin/exams", label: "Exams", icon: <FileSpreadsheet className="h-4 w-4" /> },
    { href: "/admin/exams/new", label: "Create exam", icon: <FilePlus2 className="h-4 w-4" /> },
    { href: "/admin/system/users", label: "Administrators", icon: <Users className="h-4 w-4" /> },
    { href: "/admin/system/logs", label: "Security logs", icon: <ScrollText className="h-4 w-4" /> },
    { href: "/admin/system/trash", label: "Trash bin", icon: <Trash2 className="h-4 w-4" /> },
  ],
  system: [
    { href: "/admin/system", label: "Overview", icon: <ShieldCheck className="h-4 w-4" /> },
    { href: "/admin/super", label: "Companies", icon: <Building2 className="h-4 w-4" /> },
    { href: "/admin/exams", label: "Exams", icon: <FileSpreadsheet className="h-4 w-4" /> },
    { href: "/admin/exams/new", label: "Create exam", icon: <FilePlus2 className="h-4 w-4" /> },
    { href: "/admin/system/users", label: "Administrators", icon: <Users className="h-4 w-4" /> },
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

function roleToSection(role: Role): PortalSection {
  if (role === "superadmin") return "super";
  if (role === "system_admin") return "system";
  return "company";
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
  const [activeSection, setActiveSection] = useState<PortalSection>(section);

  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/me")
      .then((res) => {
        if (res.status === 401) {
          router.replace("/login");
          return null;
        }
        return res.json() as Promise<{ user?: { role: Role } }>;
      })
      .then((data) => {
        if (mounted && data?.user?.role) {
          setActiveSection(roleToSection(data.user.role));
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [router]);

  const nav: NavLinkItem[] = navBySection[activeSection].map((item) => ({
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
