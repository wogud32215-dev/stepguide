"use client";

import { useEffect, useSyncExternalStore } from "react";

import {
  isClickRelayActive,
  publishClick,
  shouldIgnorePathname,
  type ClickPayload,
} from "@/lib/click-relay";
import { measureAtClientPoint } from "@/lib/highlight-target";

function subscribeRelayActive(onStoreChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === "stepguide:click-relay-active") onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

function getRelayActiveSnapshot() {
  return isClickRelayActive();
}

/** 텍스트 입력 중인 필드만 제외 (버튼·링크 클릭은 스텝의 핵심). */
function shouldIgnoreTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      "input:not([type='checkbox']):not([type='radio']):not([type='button']):not([type='submit']), textarea, select, [contenteditable=true]",
    ),
  );
}

export function ClickRelayListener() {
  const relayActive = useSyncExternalStore(
    subscribeRelayActive,
    getRelayActiveSnapshot,
    () => false,
  );

  useEffect(() => {
    if (!relayActive) return;

    function onPointerDown(e: PointerEvent) {
      if (e.button !== 0) return;
      if (shouldIgnorePathname(window.location.pathname)) return;
      if (shouldIgnoreTarget(e.target)) return;

      const metrics = measureAtClientPoint(e.clientX, e.clientY, e.target);
      const payload: ClickPayload = {
        clientX: e.clientX,
        clientY: e.clientY,
        viewportWidth: metrics.viewportWidth,
        viewportHeight: metrics.viewportHeight,
        elementRect: metrics.elementRect,
        t: Date.now(),
      };
      publishClick(payload);
    }

    window.addEventListener("pointerdown", onPointerDown, { capture: true });
    return () =>
      window.removeEventListener("pointerdown", onPointerDown, {
        capture: true,
      });
  }, [relayActive]);

  return null;
}