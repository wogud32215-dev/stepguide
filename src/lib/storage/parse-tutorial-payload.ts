import { clampRect } from "@/lib/geometry";
import type { BlurRegion, Hotspot, Step, Tutorial } from "@/types/tutorial";
import { parseWebpDataUrl } from "@/lib/storage/tutorial-media";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function parseHotspot(v: unknown): Hotspot | null {
  if (v === null || v === undefined) return null;
  if (!isRecord(v)) return null;
  const rect = clampRect({
    x: Number(v.x),
    y: Number(v.y),
    width: Number(v.width),
    height: Number(v.height),
  });
  return rect;
}

function parseBlurs(v: unknown): BlurRegion[] {
  if (!Array.isArray(v)) return [];
  const out: BlurRegion[] = [];
  for (const item of v) {
    if (!isRecord(item) || typeof item.id !== "string") continue;
    out.push({
      id: item.id,
      ...clampRect({
        x: Number(item.x),
        y: Number(item.y),
        width: Number(item.width),
        height: Number(item.height),
      }),
    });
  }
  return out;
}

function parseStep(raw: unknown, index: number): Step | null {
  if (!isRecord(raw) || typeof raw.id !== "string" || !raw.id.trim()) {
    return null;
  }
  const imageDataUrl =
    typeof raw.imageDataUrl === "string" ? raw.imageDataUrl : "";
  const imageWidth = Number(raw.imageWidth);
  const imageHeight = Number(raw.imageHeight);
  if (!imageDataUrl || !imageWidth || !imageHeight) return null;
  if (!parseWebpDataUrl(imageDataUrl)) return null;

  return {
    id: raw.id.trim(),
    order: index,
    imageDataUrl,
    imageWidth,
    imageHeight,
    instruction: typeof raw.instruction === "string" ? raw.instruction : "",
    hotspot: parseHotspot(raw.hotspot),
    blurs: parseBlurs(raw.blurs),
  };
}

export type ParseTutorialResult =
  | { ok: true; tutorial: Tutorial }
  | { ok: false; error: string };

export function parseTutorialPayload(
  body: unknown,
  options?: { requireId?: boolean },
): ParseTutorialResult {
  if (!isRecord(body)) {
    return { ok: false, error: "Invalid JSON body" };
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (options?.requireId && !id) {
    return { ok: false, error: "Tutorial id required" };
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) return { ok: false, error: "title required" };

  const createdAt = Number(body.createdAt) || Date.now();
  const updatedAt = Number(body.updatedAt) || Date.now();

  if (!Array.isArray(body.steps) || body.steps.length === 0) {
    return { ok: false, error: "At least one step required" };
  }

  const steps: Step[] = [];
  for (let i = 0; i < body.steps.length; i++) {
    const step = parseStep(body.steps[i], i);
    if (!step) {
      return { ok: false, error: `Invalid step at index ${i}` };
    }
    steps.push(step);
  }

  return {
    ok: true,
    tutorial: {
      id: id || crypto.randomUUID(),
      title,
      createdAt,
      updatedAt,
      steps,
    },
  };
}

export type ParseStepImageResult =
  | {
      ok: true;
      imageDataUrl: string;
      imageWidth: number;
      imageHeight: number;
    }
  | { ok: false; error: string };

export function parseStepImagePayload(body: unknown): ParseStepImageResult {
  if (!isRecord(body)) return { ok: false, error: "Invalid JSON body" };
  const imageDataUrl =
    typeof body.imageDataUrl === "string" ? body.imageDataUrl : "";
  const imageWidth = Number(body.imageWidth);
  const imageHeight = Number(body.imageHeight);
  if (!imageDataUrl || !imageWidth || !imageHeight) {
    return { ok: false, error: "imageDataUrl, imageWidth, imageHeight required" };
  }
  if (!parseWebpDataUrl(imageDataUrl)) {
    return { ok: false, error: "imageDataUrl must be data:image/webp;base64,..." };
  }
  return { ok: true, imageDataUrl, imageWidth, imageHeight };
}