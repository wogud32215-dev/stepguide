"use client";

import { Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Step } from "@/types/tutorial";

import type { EditorSelection } from "./types";

interface PropertiesPanelProps {
  step: Step | null;
  selection: EditorSelection;
  onInstructionChange: (value: string) => void;
  onHotspotRemove: () => void;
  onSelectionChange: (selection: EditorSelection) => void;
  onBlurRemove: (blurId: string) => void;
}

export function PropertiesPanel({
  step,
  selection,
  onInstructionChange,
  onHotspotRemove,
  onSelectionChange,
  onBlurRemove,
}: PropertiesPanelProps) {
  if (!step) {
    return (
      <aside className="flex w-64 shrink-0 flex-col border-l border-border p-4 text-sm text-muted-foreground">
        스텝을 선택하세요.
      </aside>
    );
  }

  return (
    <aside className="flex w-64 shrink-0 flex-col border-l border-border lg:w-72">
      <div className="border-b border-border px-4 py-2.5 text-sm font-medium">
        속성
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-5 p-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium" htmlFor="instruction">
              안내 문구
            </label>
            <Textarea
              id="instruction"
              value={step.instruction}
              placeholder="이 단계에서 할 일을 적어 주세요."
              onChange={(e) => onInstructionChange(e.target.value)}
              rows={5}
            />
          </div>

          <section className="flex flex-col gap-2">
            <span className="text-sm font-medium">클릭 박스 (Hotspot)</span>
            {step.hotspot ? (
              <button
                type="button"
                onClick={() => onSelectionChange({ kind: "hotspot" })}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left text-sm",
                  selection?.kind === "hotspot"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:bg-muted/50",
                )}
              >
                배치됨 · 캔버스에서 선택·이동 가능
              </button>
            ) : (
              <p className="text-sm text-muted-foreground">
                아직 없습니다. 캔버스에서 «클릭 박스 그리기»로 추가하세요.
              </p>
            )}
            {step.hotspot && (
              <Button variant="outline" size="sm" onClick={onHotspotRemove}>
                <Trash2Icon />
                핫스팟 삭제
              </Button>
            )}
          </section>

          <section className="flex flex-col gap-2">
            <span className="text-sm font-medium">
              블러 영역 ({step.blurs.length})
            </span>
            {step.blurs.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                «블러 영역 그리기»로 추가할 수 있습니다.
              </p>
            ) : (
              <ul className="flex flex-col gap-1">
                {step.blurs.map((blur, index) => {
                  const selected =
                    selection?.kind === "blur" && selection.id === blur.id;
                  return (
                    <li
                      key={blur.id}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-2 py-1.5 text-sm",
                        selected
                          ? "border-primary bg-primary/5"
                          : "border-border",
                      )}
                    >
                      <button
                        type="button"
                        className="min-w-0 flex-1 truncate text-left hover:underline"
                        onClick={() =>
                          onSelectionChange({ kind: "blur", id: blur.id })
                        }
                      >
                        블러 {index + 1}
                      </button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`블러 ${index + 1} 삭제`}
                        onClick={() => onBlurRemove(blur.id)}
                      >
                        <Trash2Icon />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </ScrollArea>
    </aside>
  );
}