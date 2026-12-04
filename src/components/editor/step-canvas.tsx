"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import {
  clientToPercent,
  rectFromCorners,
  resizeRectFromCorner,
  translateRect,
} from "@/lib/overlay-geometry";
import { cn } from "@/lib/utils";
import type { BlurRegion, RectPercent, Step } from "@/types/tutorial";

import type { EditorSelection, EditorTool } from "./types";

type DragMode =
  | { type: "draw"; tool: "hotspot" | "blur"; startX: number; startY: number }
  | {
      type: "move";
      target: EditorSelection;
      startX: number;
      startY: number;
      origin: RectPercent;
    }
  | {
      type: "resize";
      target: EditorSelection;
      startX: number;
      startY: number;
      origin: RectPercent;
    };

interface StepCanvasProps {
  step: Step;
  tool: EditorTool;
  selection: EditorSelection;
  onSelectionChange: (selection: EditorSelection) => void;
  onHotspotChange: (rect: RectPercent | null) => void;
  onBlurAdd: (rect: RectPercent) => string;
  onBlurUpdate: (blurId: string, rect: RectPercent) => void;
  onBlurRemove: (blurId: string) => void;
}

function percentStyle(rect: RectPercent): React.CSSProperties {
  return {
    left: `${rect.x}%`,
    top: `${rect.y}%`,
    width: `${rect.width}%`,
    height: `${rect.height}%`,
  };
}

export function StepCanvas({
  step,
  tool,
  selection,
  onSelectionChange,
  onHotspotChange,
  onBlurAdd,
  onBlurUpdate,
  onBlurRemove,
}: StepCanvasProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragMode | null>(null);
  const draftRef = useRef<RectPercent | null>(null);
  const [draft, setDraft] = useState<RectPercent | null>(null);

  const getBounds = useCallback(() => {
    return layerRef.current?.getBoundingClientRect();
  }, []);

  const resolveSelectionAt = useCallback(
    (target: EventTarget | null): EditorSelection => {
      if (!(target instanceof Element)) return null;
      const blurEl = target.closest("[data-blur-id]");
      if (blurEl instanceof HTMLElement && blurEl.dataset.blurId) {
        return { kind: "blur", id: blurEl.dataset.blurId };
      }
      if (target.closest("[data-hotspot]")) return { kind: "hotspot" };
      return null;
    },
    [],
  );

  const getRectForSelection = useCallback(
    (sel: EditorSelection): RectPercent | null => {
      if (!sel) return null;
      if (sel.kind === "hotspot") return step.hotspot;
      return step.blurs.find((b) => b.id === sel.id) ?? null;
    },
    [step.blurs, step.hotspot],
  );

  const endDrag = useCallback(() => {
    const drag = dragRef.current;
    const finishedDraft = draftRef.current;
    dragRef.current = null;
    draftRef.current = null;
    setDraft(null);
    if (!drag) return;

    if (drag.type === "draw") {
      if (!finishedDraft) return;
      if (drag.tool === "hotspot") {
        onHotspotChange(finishedDraft);
        onSelectionChange({ kind: "hotspot" });
      } else {
        const id = onBlurAdd(finishedDraft);
        onSelectionChange({ kind: "blur", id });
      }
    }
  }, [onBlurAdd, onHotspotChange, onSelectionChange]);

  useEffect(() => {
    function onPointerMove(e: PointerEvent) {
      const drag = dragRef.current;
      const bounds = getBounds();
      if (!drag || !bounds) return;

      const point = clientToPercent(e.clientX, e.clientY, bounds);

      if (drag.type === "draw") {
        const next = rectFromCorners(drag.startX, drag.startY, point.x, point.y);
        draftRef.current = next;
        setDraft(next);
        return;
      }

      const dx = point.x - drag.startX;
      const dy = point.y - drag.startY;

      if (drag.type === "move" && drag.target) {
        const next = translateRect(drag.origin, dx, dy);
        if (drag.target.kind === "hotspot") {
          onHotspotChange(next);
        } else {
          onBlurUpdate(drag.target.id, next);
        }
        return;
      }

      if (drag.type === "resize" && drag.target) {
        const next = resizeRectFromCorner(drag.origin, dx, dy);
        if (drag.target.kind === "hotspot") {
          onHotspotChange(next);
        } else {
          onBlurUpdate(drag.target.id, next);
        }
      }
    }

    function onPointerUp() {
      endDrag();
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [endDrag, getBounds, onBlurUpdate, onHotspotChange]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const bounds = getBounds();
    if (!bounds) return;

    const point = clientToPercent(e.clientX, e.clientY, bounds);
    const onHandle = (e.target as Element).closest("[data-resize-handle]");
    const hit = resolveSelectionAt(e.target);

    if (tool === "select") {
      if (onHandle && selection) {
        const origin = getRectForSelection(selection);
        if (!origin) return;
        e.preventDefault();
        dragRef.current = {
          type: "resize",
          target: selection,
          startX: point.x,
          startY: point.y,
          origin,
        };
        return;
      }

      if (hit) {
        onSelectionChange(hit);
        const origin = getRectForSelection(hit);
        if (!origin) return;
        e.preventDefault();
        dragRef.current = {
          type: "move",
          target: hit,
          startX: point.x,
          startY: point.y,
          origin,
        };
        return;
      }

      onSelectionChange(null);
      return;
    }

    if (tool === "hotspot" || tool === "blur") {
      e.preventDefault();
      onSelectionChange(null);
      dragRef.current = {
        type: "draw",
        tool,
        startX: point.x,
        startY: point.y,
      };
      const initial = rectFromCorners(point.x, point.y, point.x, point.y);
      draftRef.current = initial;
      setDraft(initial);
    }
  };

  const layerCursor =
    tool === "select" ? "default" : "crosshair";

  return (
    <div className="flex min-h-0 flex-1 items-start justify-center overflow-auto bg-muted/30 p-4">
      <div className="relative inline-block max-w-full leading-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={step.imageDataUrl}
          alt={`스텝 ${step.order + 1}`}
          width={step.imageWidth}
          height={step.imageHeight}
          draggable={false}
          className="block max-h-[calc(100vh-12rem)] w-auto max-w-full select-none"
        />
        <div
          ref={layerRef}
          className="absolute inset-0 touch-none"
          style={{ cursor: layerCursor }}
          onPointerDown={handlePointerDown}
        >
          {step.blurs.map((blur) => (
            <BlurBox
              key={blur.id}
              blur={blur}
              selected={selection?.kind === "blur" && selection.id === blur.id}
              showChrome={tool === "select"}
              onRemove={() => onBlurRemove(blur.id)}
            />
          ))}

          {step.hotspot && (
            <HotspotBox
              rect={step.hotspot}
              selected={selection?.kind === "hotspot"}
              showChrome={tool === "select"}
            />
          )}

          {draft && (
            <div
              className="pointer-events-none absolute border-2 border-dashed border-primary bg-primary/15"
              style={percentStyle(draft)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function BlurBox({
  blur,
  selected,
  showChrome,
  onRemove,
}: {
  blur: BlurRegion;
  selected: boolean;
  showChrome: boolean;
  onRemove: () => void;
}) {
  return (
    <div
      data-blur-id={blur.id}
      className={cn(
        "absolute overflow-hidden rounded-sm ring-1 ring-white/40",
        selected && showChrome && "ring-2 ring-primary",
      )}
      style={percentStyle(blur)}
    >
      <div className="size-full bg-background/10 backdrop-blur-md" />
      {selected && showChrome && (
        <>
          <button
            type="button"
            aria-label="블러 삭제"
            className="absolute top-0 right-0 z-10 flex size-6 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full border border-border bg-background text-xs shadow-sm hover:bg-muted"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
          >
            ×
          </button>
          <ResizeHandle />
        </>
      )}
    </div>
  );
}

function HotspotBox({
  rect,
  selected,
  showChrome,
}: {
  rect: RectPercent;
  selected: boolean;
  showChrome: boolean;
}) {
  return (
    <div
      data-hotspot
      className={cn(
        "absolute rounded-sm border-2 border-primary bg-primary/15",
        selected && showChrome && "ring-2 ring-primary/40",
      )}
      style={percentStyle(rect)}
    >
      {selected && showChrome && <ResizeHandle />}
    </div>
  );
}

function ResizeHandle() {
  return (
    <span
      data-resize-handle
      className="absolute right-0 bottom-0 z-10 size-3 translate-x-1/2 translate-y-1/2 cursor-se-resize rounded-sm border border-primary bg-background shadow-sm"
    />
  );
}