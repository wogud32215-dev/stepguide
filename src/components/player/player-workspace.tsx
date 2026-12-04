"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpenIcon, MousePointerClickIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTutorialStore } from "@/store/useTutorialStore";

import { PlayHeader } from "./play-header";
import { ScrollMode } from "./scroll-mode";
import { TryItMode } from "./try-it-mode";

export type PlayerView = "try" | "scroll";

interface PlayerWorkspaceProps {
  tutorialId: string;
}

export function PlayerWorkspace({ tutorialId }: PlayerWorkspaceProps) {
  const hydrated = useTutorialStore((s) => s.hydrated);
  const loadTutorial = useTutorialStore((s) => s.loadTutorial);
  const tutorial = useTutorialStore((s) => s.tutorials[tutorialId]);

  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [view, setView] = useState<PlayerView>("try");
  const [stepIndex, setStepIndex] = useState(0);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    setLoading(true);
    void loadTutorial(tutorialId).then((doc) => {
      if (cancelled) return;
      setLoading(false);
      if (!doc) setMissing(true);
    });
    return () => {
      cancelled = true;
    };
  }, [hydrated, loadTutorial, tutorialId]);

  const handleRestart = () => {
    setStepIndex(0);
    setCompleted(false);
  };

  if (loading || !hydrated) {
    return (
      <p className="p-10 text-center text-sm text-muted-foreground">
        불러오는 중…
      </p>
    );
  }

  if (missing || !tutorial) {
    return (
      <div className="mx-auto flex max-w-lg flex-col gap-4 p-10 text-center">
        <h1 className="text-lg font-semibold">튜토리얼을 찾을 수 없습니다</h1>
        <Link href="/" className={buttonVariants()}>
          홈으로
        </Link>
      </div>
    );
  }

  const total = tutorial.steps.length;

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col">
      <PlayHeader
        tutorialId={tutorialId}
        title={tutorial.title}
        current={stepIndex}
        total={total}
        completed={completed}
      />

      <Tabs
        value={view}
        onValueChange={(v) => setView(v as PlayerView)}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="border-b border-border px-4 py-2 sm:px-6">
          <TabsList className="w-full max-w-md sm:w-auto">
            <TabsTrigger value="try" className="gap-1.5">
              <MousePointerClickIcon />
              따라하기 (Try-it)
            </TabsTrigger>
            <TabsTrigger value="scroll" className="gap-1.5">
              <BookOpenIcon />
              문서 보기 (Scroll)
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="try" className="flex min-h-0 flex-1 flex-col">
          <TryItMode
            tutorial={tutorial}
            stepIndex={stepIndex}
            completed={completed}
            onStepIndexChange={setStepIndex}
            onComplete={() => setCompleted(true)}
            onRestart={handleRestart}
          />
        </TabsContent>

        <TabsContent value="scroll" className="min-h-0 flex-1 overflow-auto">
          <ScrollMode tutorial={tutorial} />
        </TabsContent>
      </Tabs>
    </div>
  );
}