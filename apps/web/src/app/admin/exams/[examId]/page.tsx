import { Suspense } from "react";
import ExamWorkspaceClient from "./workspace-client";

async function WorkspaceContent({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = await params;
  return <ExamWorkspaceClient examId={examId} />;
}

export default function Page({ params }: { params: Promise<{ examId: string }> }) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-canvas text-sm font-bold text-ink-muted">Loading...</div>}>
      <WorkspaceContent params={params} />
    </Suspense>
  );
}
