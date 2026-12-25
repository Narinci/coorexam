import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin-shell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
