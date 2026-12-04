import { clampRect } from "@/lib/geometry";
import type { Hotspot } from "@/types/tutorial";

/** 캡처 이미지 기준 핫스팟 외곽 여백 (CSS px, 뷰포트와 1:1) */
export const HIGHLIGHT_PADDING_PX = 4;

export type ViewportRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

/** 폴백: 클릭 중심 고정 박스(이미지 %) */
export const CLICK_HOTSPOT_WIDTH = 8;
export const CLICK_HOTSPOT_HEIGHT = 6;

function viewportSize() {
  return {
    width: window.innerWidth,
    height: window.innerHeight,
  };
}

/** 클릭 스텝에 넣을 강조 대상 DOM (버튼·링크·역할·리스트 행 등) */
export function pickHighlightElement(
  target: EventTarget | null,
  clientX: number,
  clientY: number,
): Element | null {
  let el: Element | null = target instanceof Element ? target : null;
  if (!el) {
    el = document.elementFromPoint(clientX, clientY);
  }
  if (!(el instanceof Element)) return null;

  const tagMatch = el.closest(
    "button, a, label, summary, input[type='button'], input[type='submit'], input[type='checkbox'], input[type='radio']",
  );
  if (tagMatch instanceof Element) return tagMatch;

  const roleMatch = el.closest(
    [
      "button",
      "tab",
      "menuitem",
      "option",
      "link",
      "switch",
      "checkbox",
      "radio",
      "treeitem",
      "menuitemcheckbox",
      "menuitemradio",
    ]
      .map((r) => `[role='${r}']`)
      .join(", "),
  );
  if (roleMatch instanceof Element) return roleMatch;

  const row = el.closest("li, [role='listitem'], [role='row']");
  if (row instanceof Element) {
    const r = row.getBoundingClientRect();
    if (r.width > 48 && r.height > 18) return row;
  }

  let cur: Element | null = el;
  const { width: vw } = viewportSize();
  for (let depth = 0; depth < 8 && cur; depth++) {
    const style = window.getComputedStyle(cur);
    const r = cur.getBoundingClientRect();
    const clickable =
      style.cursor === "pointer" ||
      cur.hasAttribute("tabindex") ||
      cur.getAttribute("role") === "button";
    if (
      clickable &&
      r.width >= 24 &&
      r.height >= 18 &&
      r.width <= vw * 0.95
    ) {
      return cur;
    }
    cur = cur.parentElement;
  }

  return el;
}

export function measureHighlightElement(
  el: Element,
): ViewportRect | null {
  const r = el.getBoundingClientRect();
  if (!Number.isFinite(r.width) || !Number.isFinite(r.height)) return null;
  if (r.width < 2 || r.height < 2) return null;
  return {
    left: r.left,
    top: r.top,
    width: r.width,
    height: r.height,
  };
}

export function measureAtClientPoint(
  clientX: number,
  clientY: number,
  target?: EventTarget | null,
): { elementRect: ViewportRect | null; viewportWidth: number; viewportHeight: number } {
  const { width: viewportWidth, height: viewportHeight } = viewportSize();
  const el = pickHighlightElement(target ?? null, clientX, clientY);
  const elementRect = el ? measureHighlightElement(el) : null;
  return { elementRect, viewportWidth, viewportHeight };
}

/** 뷰포트 CSS 좌표 → 스크린샷과 1:1인 이미지 % 사각형 */
export function viewportRectToHotspot(
  rect: ViewportRect,
  viewportWidth: number,
  viewportHeight: number,
  paddingPx = HIGHLIGHT_PADDING_PX,
): Hotspot {
  const pad = paddingPx;
  const left = rect.left - pad;
  const top = rect.top - pad;
  const width = rect.width + pad * 2;
  const height = rect.height + pad * 2;
  return clampRect({
    x: (left / viewportWidth) * 100,
    y: (top / viewportHeight) * 100,
    width: (width / viewportWidth) * 100,
    height: (height / viewportHeight) * 100,
  });
}

export function clickPointFallbackHotspot(
  clientX: number,
  clientY: number,
  viewportWidth: number,
  viewportHeight: number,
): Hotspot {
  const cx = (clientX / viewportWidth) * 100;
  const cy = (clientY / viewportHeight) * 100;
  return clampRect({
    x: cx - CLICK_HOTSPOT_WIDTH / 2,
    y: cy - CLICK_HOTSPOT_HEIGHT / 2,
    width: CLICK_HOTSPOT_WIDTH,
    height: CLICK_HOTSPOT_HEIGHT,
  });
}