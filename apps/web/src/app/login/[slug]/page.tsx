import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";

async function OrgLoginContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <LoginForm organizationSlug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-canvas text-sm font-bold text-ink-muted">Loading...</div>}>
      <OrgLoginContent params={params} />
    </Suspense>
  );
}
