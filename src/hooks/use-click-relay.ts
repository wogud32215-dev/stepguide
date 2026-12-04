"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { createId } from "@/lib/id";
import {
  clickToHotspot,
  isStaleClick,
  LAST_CLICK_KEY,
  parseClickPayload,
  RELAY_SESSION_KEY,
  setClickRelayActive,
  type ClickPayload,
} from "@/lib/click-relay";
import type { Hotspot } from "@/types/tutorial";

const POLL_MS = 200;

export function useClickRelay(
  enabled: boolean,
  onClick?: (payload: ClickPayload) => void,
) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const lastClickRef = useRef<ClickPayload | null>(null);
  const onClickRef = useRef(onClick);
  onClickRef.current = onClick;

  useEffect(() => {
    if (!enabled) {
      setClickRelayActive(false);
      return;
    }
    const id = createId();
    setSessionId(id);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(RELAY_SESSION_KEY, id);
    }
    setClickRelayActive(true);
    return () => {
      setClickRelayActive(false);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    function ingest(payload: ClickPayload | null, notify: boolean) {
      if (!payload) return;
      lastClickRef.current = payload;
      if (notify && !isStaleClick(payload)) {
        onClickRef.current?.(payload);
      }
    }

    function onStorage(e: StorageEvent) {
      if (e.key !== LAST_CLICK_KEY) return;
      ingest(parseClickPayload(e.newValue), true);
    }
    window.addEventListener("storage", onStorage);

    const poll = window.setInterval(() => {
      if (!sessionId) return;
      void fetch(`/api/click-relay?session=${encodeURIComponent(sessionId)}`)
        .then((res) => res.json())
        .then((raw) => {
          const data = raw as { click?: ClickPayload | null };
          const next = data.click ?? null;
          const prev = lastClickRef.current;
          if (next && (!prev || next.t !== prev.t)) {
            ingest(next, true);
          }
        })
        .catch(() => undefined);
    }, POLL_MS);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.clearInterval(poll);
    };
  }, [enabled, sessionId]);

  const consumeHotspot = useCallback((): Hotspot | null => {
    const payload = lastClickRef.current;
    if (!payload || isStaleClick(payload)) return null;
    lastClickRef.current = null;
    return clickToHotspot(payload);
  }, []);

  return { sessionId, consumeHotspot };
}