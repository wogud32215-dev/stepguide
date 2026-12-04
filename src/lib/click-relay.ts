import {
  clickPointFallbackHotspot,
  type ViewportRect,
  viewportRectToHotspot,
} from "@/lib/highlight-target";
import type { Hotspot } from "@/types/tutorial";

export const RELAY_ACTIVE_KEY = "stepguide:click-relay-active";
export const LAST_CLICK_KEY = "stepguide:last-click";
export const RELAY_SESSION_KEY = "stepguide:relay-session";

export type { ViewportRect };

/** 캡처 시점 기준 허용 클릭 시각 차이 */
export const CLICK_MAX_AGE_MS = 4500;

export type ClickPayload = {
  clientX: number;
  clientY: number;
  viewportWidth: number;
  viewportHeight: number;
  t: number;
  /** 클릭 시점 강조 대상의 getBoundingClientRect (CSS px) */
  elementRect?: ViewportRect | null;
};

export function isClickRelayActive(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(RELAY_ACTIVE_KEY) === "1";
}

export function setClickRelayActive(active: boolean) {
  if (typeof window === "undefined") return;
  if (active) {
    window.localStorage.setItem(RELAY_ACTIVE_KEY, "1");
  } else {
    window.localStorage.removeItem(RELAY_ACTIVE_KEY);
  }
}

export function publishClick(payload: ClickPayload) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LAST_CLICK_KEY, JSON.stringify(payload));
}

export function parseClickPayload(raw: string | null): ClickPayload | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as ClickPayload;
    if (
      !Number.isFinite(data.clientX) ||
      !Number.isFinite(data.clientY) ||
      !Number.isFinite(data.viewportWidth) ||
      !Number.isFinite(data.viewportHeight) ||
      data.viewportWidth <= 0 ||
      data.viewportHeight <= 0
    ) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

/** 뷰포트 기준 강조 영역(또는 클릭점)을 캡처 이미지 % 사각형으로 변환한다. */
export function clickToHotspot(payload: ClickPayload): Hotspot {
  const { viewportWidth: vw, viewportHeight: vh } = payload;
  if (
    payload.elementRect &&
    vw > 0 &&
    vh > 0
  ) {
    return viewportRectToHotspot(payload.elementRect, vw, vh);
  }
  return clickPointFallbackHotspot(
    payload.clientX,
    payload.clientY,
    vw,
    vh,
  );
}

export function isStaleClick(payload: ClickPayload, now = Date.now()): boolean {
  return now - payload.t > CLICK_MAX_AGE_MS;
}

/** StepGuide UI 페이지에서는 클릭을 수집하지 않는다(공유 탭 전용). */
export function shouldIgnorePathname(pathname: string): boolean {
  return (
    pathname.startsWith("/record") ||
    pathname.startsWith("/edit") ||
    pathname.startsWith("/play")
  );
}