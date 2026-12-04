"use client";

import { XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { percentStyle } from "@/components/player/percent-style";
import type { Hotspot } from "@/types/tutorial";

export interface DraftStep {
  id: string;
  imageDataUrl: string;
  imageWidth: number;
  imageHeight: number;
  hotspot?: Hotspot | null;
}

interface DraftStripProps {
  steps: DraftStep[];
  onRemove: (stepId: string) => void;
}

export function DraftStrip({ steps, onRemove }: DraftStripProps) {
  if (steps.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        캡처하거나 추가한 스텝이 여기에 순서대로 표시됩니다.
      </div>
    );
  }

  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {steps.map((step, index) => (
        <li
          key={step.id}
          className="group relative overflow-hidden rounded-lg bg-muted ring-1 ring-foreground/10"
        >
          <div className="relative inline-block w-full leading-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={step.imageDataUrl}
              alt={`스텝 ${index + 1}`}
              width={step.imageWidth}
              height={step.imageHeight}
              className="block w-full max-w-full select-none"
            />
            {step.hotspot && (
              <span
                className="pointer-events-none absolute inset-0"
                aria-hidden
              >
                <span
                  className="absolute rounded-sm border-2 border-primary bg-primary/30"
                  style={percentStyle(step.hotspot)}
                  title="자동 기록된 클릭 위치"
                />
              </span>
            )}
          </div>
          <span className="absolute top-1.5 left-1.5 rounded-md bg-background/90 px-1.5 py-0.5 text-xs font-medium">
            {index + 1}
          </span>
          {step.hotspot && (
            <span className="absolute bottom-1.5 left-1.5 rounded-md bg-primary/90 px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
              클릭
            </span>
          )}
          <Button
            variant="secondary"
            size="icon-xs"
            aria-label={`스텝 ${index + 1} 삭제`}
            className="absolute top-1.5 right-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
            onClick={() => onRemove(step.id)}
          >
            <XIcon />
          </Button>
        </li>
      ))}
    </ol>
  );
}