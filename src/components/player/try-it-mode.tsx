"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowRightIcon, PartyPopperIcon, RotateCcwIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Tutorial } from "@/types/tutorial";

import { StepScene } from "./step-scene";

interface TryItModeProps {
  tutorial: Tutorial;
  stepIndex: number;
  completed: boolean;
  onStepIndexChange: (index: number) => void;
  onComplete: () => void;
  onRestart: () => void;
}

export function TryItMode({
  tutorial,
  stepIndex,
  completed,
  onStepIndexChange,
  onComplete,
  onRestart,
}: TryItModeProps) {
  const [shake, setShake] = useState(false);
  const [misclickHint, setMisclickHint] = useState(false);

  const steps = tutorial.steps;
  const step = steps[stepIndex];

  const goNext = useCallback(() => {
    if (stepIndex >= steps.length - 1) {
      onComplete();
      return;
    }
    onStepIndexChange(stepIndex + 1);
  }, [onComplete, onStepIndexChange, stepIndex, steps.length]);

  const goPrev = useCallback(() => {
    if (completed) return;
    if (stepIndex > 0) onStepIndexChange(stepIndex - 1);
  }, [completed, onStepIndexChange, stepIndex]);

  useEffect(() => {
    if (completed) return;
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLElement &&
        (e.target.closest("input") || e.target.closest("textarea"))
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [completed, goNext, goPrev]);

  const handleMisclick = useCallback(() => {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(40);
    }
    setShake(true);
    setMisclickHint(true);
    window.setTimeout(() => setShake(false), 450);
    window.setTimeout(() => setMisclickHint(false), 2200);
  }, []);

  if (completed) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
        <PartyPopperIcon className="size-14 text-primary" />
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-semibold tracking-tight">
            튜토리얼을 완료했습니다!
          </h2>
          <p className="text-sm text-muted-foreground">
            {tutorial.title} · 총 {steps.length}단계
          </p>
        </div>
        <Button onClick={onRestart}>
          <RotateCcwIcon />
          다시 시작
        </Button>
      </div>
    );
  }

  if (!step) {
    return (
      <p className="p-10 text-center text-sm text-muted-foreground">
        표시할 스텝이 없습니다.
      </p>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center gap-4 px-4 py-6">
      <div
        className={cn(
          "w-full max-w-5xl transition-transform",
          shake && "animate-[play-shake_0.45s_ease-in-out]",
        )}
      >
        <StepScene
          step={step}
          mode="try"
          showInstruction
          onHotspotClick={goNext}
          onMissedClick={step.hotspot ? handleMisclick : undefined}
          className="mx-auto w-full"
          imgClassName="mx-auto max-h-[calc(100vh-14rem)] w-auto"
        />
      </div>

      {misclickHint && (
        <p
          className="text-sm font-medium text-destructive"
          role="status"
        >
          표시된 영역을 클릭해 주세요
        </p>
      )}

      {!step.hotspot && (
        <Button onClick={goNext} className="gap-2">
          다음
          <ArrowRightIcon />
        </Button>
      )}

      <p className="text-xs text-muted-foreground">
        ← → 키로 이전·다음 스텝으로 이동할 수 있습니다.
      </p>
    </div>
  );
}