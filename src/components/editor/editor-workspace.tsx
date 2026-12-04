"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { usePasteImages } from "@/hooks/use-paste-drop";
import { compressImageFile } from "@/lib/imageUtils";
import { useTutorialStore } from "@/store/useTutorialStore";

import { EditorHeader } from "./editor-header";
import { EditorToolbar } from "./editor-toolbar";
import { PropertiesPanel } from "./properties-panel";
import { StepCanvas } from "./step-canvas";
import { StepSidebar } from "./step-sidebar";
import type { EditorSelection, EditorTool } from "./types";

interface EditorWorkspaceProps {
  tutorialId: string;
}

export function EditorWorkspace({ tutorialId }: EditorWorkspaceProps) {
  const hydrated = useTutorialStore((s) => s.hydrated);
  const loadTutorial = useTutorialStore((s) => s.loadTutorial);
  const tutorial = useTutorialStore((s) => s.tutorials[tutorialId]);
  const renameTutorial = useTutorialStore((s) => s.renameTutorial);
  const addSteps = useTutorialStore((s) => s.addSteps);
  const removeStep = useTutorialStore((s) => s.removeStep);
  const reorderStep = useTutorialStore((s) => s.reorderStep);
  const updateStep = useTutorialStore((s) => s.updateStep);
  const setHotspot = useTutorialStore((s) => s.setHotspot);
  const addBlur = useTutorialStore((s) => s.addBlur);
  const updateBlur = useTutorialStore((s) => s.updateBlur);
  const removeBlur = useTutorialStore((s) => s.removeBlur);

  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [tool, setTool] = useState<EditorTool>("hotspot");
  const [selection, setSelection] = useState<EditorSelection>(null);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving">("saved");

  const steps = tutorial?.steps ?? [];
  const selectedStep = useMemo(
    () => steps.find((s) => s.id === selectedStepId) ?? steps[0] ?? null,
    [steps, selectedStepId],
  );

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    setLoading(true);
    void loadTutorial(tutorialId).then((doc) => {
      if (cancelled) return;
      setLoading(false);
      if (!doc) {
        setMissing(true);
        return;
      }
      setSelectedStepId(doc.steps[0]?.id ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [hydrated, loadTutorial, tutorialId]);

  useEffect(() => {
    if (steps.length === 0) {
      setSelectedStepId(null);
      return;
    }
    if (!selectedStepId || !steps.some((s) => s.id === selectedStepId)) {
      setSelectedStepId(steps[0].id);
    }
  }, [steps, selectedStepId]);

  const updatedAt = tutorial?.updatedAt;
  useEffect(() => {
    if (!updatedAt) return;
    setSaveStatus("saving");
    const timer = setTimeout(() => setSaveStatus("saved"), 450);
    return () => clearTimeout(timer);
  }, [updatedAt, steps, tutorial?.title]);

  const handlePaste = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      const images = [];
      for (const file of files) {
        try {
          images.push(await compressImageFile(file));
        } catch (err) {
          console.error("[stepguide] paste compress failed", err);
        }
      }
      if (images.length === 0) return;
      addSteps(
        tutorialId,
        images.map((image) => ({
          imageDataUrl: image.dataUrl,
          imageWidth: image.width,
          imageHeight: image.height,
        })),
      );
    },
    [addSteps, tutorialId],
  );

  usePasteImages(handlePaste);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Delete" && e.key !== "Backspace") return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.closest("textarea") ||
          target.closest("input") ||
          target.isContentEditable)
      ) {
        return;
      }
      if (selection?.kind === "blur" && selectedStep) {
        e.preventDefault();
        removeBlur(tutorialId, selectedStep.id, selection.id);
        setSelection(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [removeBlur, selection, selectedStep, tutorialId]);

  const moveStep = useCallback(
    (stepId: string, direction: -1 | 1) => {
      const from = steps.findIndex((s) => s.id === stepId);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= steps.length) return;
      reorderStep(tutorialId, from, to);
    },
    [reorderStep, steps, tutorialId],
  );

  const handleRemoveStep = useCallback(
    (stepId: string) => {
      const index = steps.findIndex((s) => s.id === stepId);
      removeStep(tutorialId, stepId);
      if (selectedStepId === stepId) {
        const next = steps[index + 1] ?? steps[index - 1];
        setSelectedStepId(next?.id ?? null);
      }
      setSelection(null);
    },
    [removeStep, selectedStepId, steps, tutorialId],
  );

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
        <p className="text-sm text-muted-foreground">
          저장된 데이터가 없거나 삭제되었습니다.
        </p>
        <Link href="/" className={buttonVariants()}>
          홈으로
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col">
      <EditorHeader
        tutorialId={tutorialId}
        title={tutorial.title}
        saveStatus={saveStatus}
        onTitleChange={(title) => renameTutorial(tutorialId, title)}
      />

      <div className="flex min-h-0 flex-1">
        <StepSidebar
          steps={steps}
          selectedStepId={selectedStep?.id ?? null}
          onSelect={(id) => {
            setSelectedStepId(id);
            setSelection(null);
          }}
          onMoveUp={(id) => moveStep(id, -1)}
          onMoveDown={(id) => moveStep(id, 1)}
          onRemove={handleRemoveStep}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          {selectedStep ? (
            <>
              <EditorToolbar tool={tool} onToolChange={setTool} />
              <StepCanvas
                step={selectedStep}
                tool={tool}
                selection={selection}
                onSelectionChange={setSelection}
                onHotspotChange={(rect) =>
                  setHotspot(tutorialId, selectedStep.id, rect)
                }
                onBlurAdd={(rect) => addBlur(tutorialId, selectedStep.id, rect)}
                onBlurUpdate={(blurId, rect) =>
                  updateBlur(tutorialId, selectedStep.id, blurId, rect)
                }
                onBlurRemove={(blurId) => {
                  removeBlur(tutorialId, selectedStep.id, blurId);
                  if (selection?.kind === "blur" && selection.id === blurId) {
                    setSelection(null);
                  }
                }}
              />
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
              스텝이 없습니다. Ctrl+V로 이미지를 붙여 넣어 추가하세요.
            </div>
          )}
        </div>

        <PropertiesPanel
          step={selectedStep}
          selection={selection}
          onInstructionChange={(instruction) =>
            selectedStep &&
            updateStep(tutorialId, selectedStep.id, { instruction })
          }
          onHotspotRemove={() => {
            if (!selectedStep) return;
            setHotspot(tutorialId, selectedStep.id, null);
            setSelection(null);
          }}
          onSelectionChange={setSelection}
          onBlurRemove={(blurId) => {
            if (!selectedStep) return;
            removeBlur(tutorialId, selectedStep.id, blurId);
            if (selection?.kind === "blur" && selection.id === blurId) {
              setSelection(null);
            }
          }}
        />
      </div>
    </div>
  );
}