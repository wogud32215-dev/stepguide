import { clampRect } from "@/lib/geometry";
import type { RectPercent } from "@/types/tutorial";

const MIN_RECT_PERCENT = 1.5;

export function clientToPercent(
  clientX: number,
  clientY: number,
  bounds: DOMRect,
): { x: number; y: number } {
  if (bounds.width <= 0 || bounds.height <= 0) {
    return { x: 0, y: 0 };
  }
  const x = ((clientX - bounds.left) / bounds.width) * 100;
  const y = ((clientY - bounds.top) / bounds.height) * 100;
  return {
    x: Math.min(100, Math.max(0, x)),
    y: Math.min(100, Math.max(0, y)),
  };
}

export function rectFromCorners(
  ax: number,
  ay: number,
  bx: number,
  by: number,
): RectPercent {
  const x = Math.min(ax, bx);
  const y = Math.min(ay, by);
  let width = Math.abs(bx - ax);
  let height = Math.abs(by - ay);
  width = Math.max(MIN_RECT_PERCENT, width);
  height = Math.max(MIN_RECT_PERCENT, height);
  return clampRect({ x, y, width, height });
}

export function translateRect(
  rect: RectPercent,
  dx: number,
  dy: number,
): RectPercent {
  return clampRect({
    ...rect,
    x: rect.x + dx,
    y: rect.y + dy,
  });
}

export function resizeRectFromCorner(
  rect: RectPercent,
  dw: number,
  dh: number,
): RectPercent {
  return clampRect({
    ...rect,
    width: Math.max(MIN_RECT_PERCENT, rect.width + dw),
    height: Math.max(MIN_RECT_PERCENT, rect.height + dh),
  });
}