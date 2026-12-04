import type { Metadata } from "next";
import { Suspense } from "react";

import { EditorWorkspace } from "@/components/editor/editor-workspace";

export const metadata: Metadata = {
  title: "튜토리얼 편집 · StepGuide",
};

async function EditPageInner({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditorWorkspace tutorialId={id} />;
}

export default function EditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <p className="p-10 text-center text-sm text-muted-foreground">
          불러오는 중…
        </p>
      }
    >
      <EditPageInner params={params} />
    </Suspense>
  );
}