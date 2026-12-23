import { Suspense } from "react";
import ExamWorkspaceClient from "./workspace-client";

async function WorkspaceContent({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = await params;
  return <ExamWorkspaceClient examId={examId} />;
}

export default function Page({ params }: { params: Promise<{ examId: string }> }) {
  return (
    <Suspense>
      <WorkspaceContent params={params} />
    </Suspense>
  );
}
