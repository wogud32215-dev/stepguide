import type { Metadata } from "next";
import { Suspense } from "react";

import { PlayerWorkspace } from "@/components/player/player-workspace";

export const metadata: Metadata = {
  title: "미리보기 · StepGuide",
};

async function PlayPageInner({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PlayerWorkspace tutorialId={id} />;
}

export default function PlayPage({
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
      <PlayPageInner params={params} />
    </Suspense>
  );
}