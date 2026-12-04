"use client";

import {
  ChevronDownIcon,
  ChevronUpIcon,
  Trash2Icon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { Step } from "@/types/tutorial";

interface StepSidebarProps {
  steps: Step[];
  selectedStepId: string | null;
  onSelect: (stepId: string) => void;
  onMoveUp: (stepId: string) => void;
  onMoveDown: (stepId: string) => void;
  onRemove: (stepId: string) => void;
}

export function StepSidebar({
  steps,
  selectedStepId,
  onSelect,
  onMoveUp,
  onMoveDown,
  onRemove,
}: StepSidebarProps) {
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-border lg:w-64">
      <div className="border-b border-border px-3 py-2.5 text-sm font-medium">
        스텝 <span className="text-muted-foreground">{steps.length}</span>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <ol className="flex flex-col gap-2 p-2">
          {steps.map((step, index) => {
            const selected = step.id === selectedStepId;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => onSelect(step.id)}
                  className={cn(
                    "group flex w-full flex-col gap-1.5 rounded-lg p-2 text-left ring-1 transition-colors",
                    selected
                      ? "bg-muted ring-primary"
                      : "ring-foreground/10 hover:bg-muted/60",
                  )}
                >
                  <span className="text-xs font-medium text-muted-foreground">
                    {index + 1}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={step.imageDataUrl}
                    alt=""
                    className="aspect-video w-full rounded-md bg-background object-contain"
                  />
                </button>
                <div className="mt-1 flex justify-end gap-0.5 px-1">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="위로"
                    disabled={index === 0}
                    onClick={() => onMoveUp(step.id)}
                  >
                    <ChevronUpIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="아래로"
                    disabled={index === steps.length - 1}
                    onClick={() => onMoveDown(step.id)}
                  >
                    <ChevronDownIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="스텝 삭제"
                    onClick={() => onRemove(step.id)}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      </ScrollArea>
      <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
        Ctrl+V로 클립보드 이미지를 새 스텝으로 추가할 수 있습니다.
      </p>
    </aside>
  );
}