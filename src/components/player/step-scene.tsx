"use client";

import { cn } from "@/lib/utils";
import type { BlurRegion, Hotspot, Step } from "@/types/tutorial";

import { percentStyle } from "./percent-style";

interface StepSceneProps {
  step: Step;
  mode: "try" | "doc";
  showInstruction?: boolean;
  onHotspotClick?: () => void;
  onMissedClick?: () => void;
  className?: string;
  imgClassName?: string;
}

export function StepScene({
  step,
  mode,
  showInstruction = false,
  onHotspotClick,
  onMissedClick,
  className,
  imgClassName,
}: StepSceneProps) {
  const interactive = mode === "try";

  return (
    <div className={cn("relative inline-block max-w-full leading-none", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={step.imageDataUrl}
        alt={`스텝 ${step.order + 1}`}
        width={step.imageWidth}
        height={step.imageHeight}
        draggable={false}
        className={cn(
          "block w-full max-w-full select-none",
          imgClassName,
        )}
      />
      <div
        className={cn(
          "absolute inset-0",
          interactive && !step.hotspot && onMissedClick && "cursor-default",
        )}
        onClick={
          interactive && onMissedClick
            ? (e) => {
                if ((e.target as Element).closest("[data-hotspot]")) return;
                onMissedClick();
              }
            : undefined
        }
        onKeyDown={undefined}
        role={interactive ? "presentation" : undefined}
      >
        {step.blurs.map((blur) => (
          <BlurLayer key={blur.id} blur={blur} />
        ))}

        {step.hotspot && (
          <HotspotLayer
            hotspot={step.hotspot}
            pulse={interactive}
            interactive={interactive}
            onClick={
              interactive
                ? (e) => {
                    e.stopPropagation();
                    onHotspotClick?.();
                  }
                : undefined
            }
          />
        )}

        {showInstruction && step.hotspot && step.instruction.trim() && (
          <InstructionBubble
            hotspot={step.hotspot}
            text={step.instruction}
          />
        )}
      </div>
    </div>
  );
}

function BlurLayer({ blur }: { blur: BlurRegion }) {
  return (
    <div
      className="pointer-events-none absolute overflow-hidden rounded-sm ring-1 ring-white/30"
      style={percentStyle(blur)}
    >
      <div className="size-full bg-background/10 backdrop-blur-md" />
    </div>
  );
}

function HotspotLayer({
  hotspot,
  pulse,
  interactive,
  onClick,
}: {
  hotspot: Hotspot;
  pulse: boolean;
  interactive: boolean;
  onClick?: (e: React.MouseEvent) => void;
}) {
  return (
    <button
      type="button"
      data-hotspot
      onClick={onClick}
      disabled={!interactive}
      aria-label="다음 단계로 이동할 영역"
      className={cn(
        "absolute overflow-visible rounded-sm border-2 border-primary bg-primary/10",
        interactive && "cursor-pointer hover:bg-primary/20",
        !interactive && "pointer-events-none border-primary/80 bg-primary/5",
      )}
      style={percentStyle(hotspot)}
    >
      {pulse && (
        <>
          <span className="pointer-events-none absolute inset-0 animate-ping rounded-sm border-2 border-primary opacity-75" />
          <span className="pointer-events-none absolute inset-0 rounded-sm border-2 border-primary shadow-[0_0_0_4px] shadow-primary/25" />
        </>
      )}
    </button>
  );
}

function InstructionBubble({
  hotspot,
  text,
}: {
  hotspot: Hotspot;
  text: string;
}) {
  const centerY = hotspot.y + hotspot.height / 2;
  const showAbove = centerY > 50;
  const anchorX = Math.min(88, Math.max(12, hotspot.x + hotspot.width / 2));

  return (
    <div
      className="pointer-events-none absolute z-20 max-w-[min(20rem,calc(100%-1rem))] rounded-lg border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md"
      style={{
        left: `${anchorX}%`,
        top: showAbove ? `${hotspot.y}%` : `${hotspot.y + hotspot.height}%`,
        transform: showAbove
          ? "translate(-50%, calc(-100% - 10px))"
          : "translate(-50%, 10px)",
      }}
    >
      <span
        className={cn(
          "absolute left-1/2 size-2.5 -translate-x-1/2 rotate-45 border border-border bg-popover",
          showAbove ? "bottom-0 translate-y-1/2 border-t-0 border-l-0" : "top-0 -translate-y-1/2 border-b-0 border-r-0",
        )}
        aria-hidden
      />
      {text}
    </div>
  );
}