"use client";

import { Badge } from "@/components/ui/badge";
import type { Tutorial } from "@/types/tutorial";

import { StepScene } from "./step-scene";

interface ScrollModeProps {
  tutorial: Tutorial;
}

export function ScrollMode({ tutorial }: ScrollModeProps) {
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      <ol className="flex flex-col gap-8">
        {tutorial.steps.map((step, index) => (
          <li
            key={step.id}
            className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
              <Badge variant="secondary" className="shrink-0">
                스텝 {index + 1}
              </Badge>
              {step.instruction.trim() ? (
                <p className="text-sm text-foreground">{step.instruction}</p>
              ) : (
                <p className="text-sm text-muted-foreground">안내 문구 없음</p>
              )}
            </div>
            <StepScene
              step={step}
              mode="doc"
              className="mx-auto w-full"
              imgClassName="mx-auto w-full rounded-md"
            />
          </li>
        ))}
      </ol>
    </div>
  );
}