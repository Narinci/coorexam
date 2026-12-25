"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  Building2,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  ScrollText,
  Trash2,
  Users,
} from "lucide-react";
import type { Role } from "@coreexam/shared";
import { AppShell, Badge, Button, type NavLinkItem } from "@coreexam/ui";
import { clearClientCache } from "@/lib/client-cache";

export type PortalSection = "super" | "system" | "company";

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  companyId: string | null;
}

const AdminUserContext = createContext<AdminUser | null>(null);

export function useAdminUser() {
  return useContext(AdminUserContext);
}

const navBySection: Record<PortalSection, Array<{ href: string; label: string; icon: ReactNode }>> = {
  super: [
    { href: "/admin/super", label: "Companies", icon: <Building2 className="h-4 w-4" /> },
    { href: "/admin/system/users", label: "Administrators", icon: <Users className="h-4 w-4" /> },
    { href: "/admin/system/logs", label: "Security logs", icon: <ScrollText className="h-4 w-4" /> },
    { href: "/admin/system/trash", label: "Trash bin", icon: <Trash2 className="h-4 w-4" /> },
  ],
  system: [
    { href: "/admin/super", label: "Companies", icon: <Building2 className="h-4 w-4" /> },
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

function sectionFromPath(pathname: string): PortalSection {
  if (pathname.startsWith("/admin/company")) return "company";
  if (pathname.startsWith("/admin/system")) return "system";
  return "super";
}

export function AdminShell({
  section,
  brandTitle,
  accentColor,
  children,
}: {
  section?: PortalSection;
  brandTitle?: string;
  accentColor?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [activeSection, setActiveSection] = useState<PortalSection>(() => section ?? sectionFromPath(pathname));

  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/me")
      .then((res) => {
        if (res.status === 401) {
          router.replace("/login");
          return null;
        }
        return res.json() as Promise<{ user?: AdminUser }>;
      })
      .then((data) => {
        if (mounted && data?.user) {
          setCurrentUser(data.user);
          setActiveSection(roleToSection(data.user.role));
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [router]);

  if (pathname.startsWith("/admin/super/companies/")) {
    return <AdminUserContext.Provider value={currentUser}>{children}</AdminUserContext.Provider>;
  }

  const nav: NavLinkItem[] = navBySection[activeSection].map((item) => ({
    ...item,
    active: pathname === item.href,
  }));

  async function signOut() {
    clearClientCache();
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <AdminUserContext.Provider value={currentUser}>
      <AppShell
        logoSrc="/narinci-logo.png"
        brandTitle={brandTitle ?? "Coorexam"}
        roleLabel={labels[activeSection]}
        accentColor={accentColor}
        nav={nav}
        user={currentUser ? { fullName: currentUser.fullName, email: currentUser.email } : null}
        topRight={
          <Badge tone={activeSection === "super" ? "accent" : "dark"}>{labels[activeSection]}</Badge>
        }
        renderLink={(item, className) => (
          <Link href={item.href} prefetch className={className}>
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
    </AdminUserContext.Provider>
  );
}
