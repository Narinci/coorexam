import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";

async function OrgLoginContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <LoginForm organizationSlug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense>
      <OrgLoginContent params={params} />
    </Suspense>
  );
}
