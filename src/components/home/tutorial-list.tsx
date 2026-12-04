"use client";

import { useTutorialStore } from "@/store/useTutorialStore";

import { TutorialCard } from "./tutorial-card";

const gridClass = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

export function TutorialList() {
  const hydrated = useTutorialStore((s) => s.hydrated);
  const summaries = useTutorialStore((s) => s.summaries);

  if (!hydrated) {
    return (
      <div className={gridClass} aria-busy="true">
        {Array.from({ length: 3 }, (_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-xl ring-1 ring-foreground/10"
          >
            <div className="aspect-video animate-pulse bg-muted" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (summaries.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
        아직 만든 튜토리얼이 없습니다. 위에서 녹화나 이미지로 첫 튜토리얼을
        만들어 보세요.
      </div>
    );
  }

  return (
    <div className={gridClass}>
      {summaries.map((summary) => (
        <TutorialCard key={summary.id} summary={summary} />
      ))}
    </div>
  );
}
