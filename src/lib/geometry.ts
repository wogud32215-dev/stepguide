import type { RectPercent } from "@/types/tutorial";

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** 사각형이 이미지(0–100%) 밖으로 나가지 않도록 보정한다. */
export function clampRect(rect: RectPercent): RectPercent {
  const x = clamp(rect.x, 0, 100);
  const y = clamp(rect.y, 0, 100);
  return {
    x,
    y,
    width: clamp(rect.width, 0, 100 - x),
    height: clamp(rect.height, 0, 100 - y),
  };
}
