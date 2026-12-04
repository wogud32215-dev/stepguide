import { clampRect } from "@/lib/geometry";

import type { ExtensionStepPayload } from "./types";

export const MAX_STEPS_PER_SESSION = 200;

function stepFingerprint(
  step: Pick<ExtensionStepPayload, "imageDataUrl" | "imageWidth" | "imageHeight">,
) {
  const url = step.imageDataUrl;
  return `${step.imageWidth}x${step.imageHeight}:${url.length}:${url.slice(48, 900)}`;
}

function isDuplicateStep(
  prev: ExtensionStepPayload,
  next: Omit<ExtensionStepPayload, "id">,
): boolean {
  if (next.t - prev.t > 600) return false;
  if (prev.afterNavigation !== next.afterNavigation) return false;
  if (prev.imageWidth !== next.imageWidth || prev.imageHeight !== next.imageHeight) {
    return false;
  }
  return stepFingerprint(prev) === stepFingerprint(next);
}

export type AppendResult = {
  list: ExtensionStepPayload[];
  entry: ExtensionStepPayload;
  deduped: boolean;
};

export function appendStepToList(
  list: ExtensionStepPayload[],
  step: Omit<ExtensionStepPayload, "id">,
): AppendResult {
  if (!step.hotspot) {
    return {
      list,
      entry: list[list.length - 1] ?? {
        id: "skip",
        t: step.t,
        imageDataUrl: "",
        imageWidth: 0,
        imageHeight: 0,
        hotspot: null,
      },
      deduped: true,
    };
  }

  if (step.clickKey) {
    const dup = list.find(
      (s) => s.clickKey === step.clickKey && step.t - s.t < 8000,
    );
    if (dup) return { list, entry: dup, deduped: true };
  }

  const last = list[list.length - 1];
  if (last && isDuplicateStep(last, step)) {
    return { list, entry: last, deduped: true };
  }

  const entry: ExtensionStepPayload = {
    id: `${step.t}-${list.length}`,
    ...step,
    hotspot: step.hotspot ? clampRect(step.hotspot) : null,
  };
  const next = [...list, entry];
  if (next.length > MAX_STEPS_PER_SESSION) {
    next.splice(0, next.length - MAX_STEPS_PER_SESSION);
  }
  return { list: next, entry, deduped: false };
}

export function listStepsAfter(
  list: ExtensionStepPayload[],
  after: number,
): ExtensionStepPayload[] {
  return list.filter((s) => s.t > after);
}