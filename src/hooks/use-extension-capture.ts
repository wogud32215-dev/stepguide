"use client";

import { useEffect, useRef } from "react";

import type { ExtensionStepPayload } from "@/lib/extension-step-store";
import { compressDataUrl } from "@/lib/imageUtils";
import type { Hotspot } from "@/types/tutorial";

const DEFAULT_POLL_MS = 500;
const DEV_POLL_MS = 200;
const MIN_POLL_MS = 200;

function extensionPollMs(): number {
  const raw = process.env.NEXT_PUBLIC_EXTENSION_POLL_MS;
  const parsed = raw !== undefined && raw !== "" ? Number(raw) : NaN;
  if (Number.isFinite(parsed) && parsed >= MIN_POLL_MS) {
    return Math.floor(parsed);
  }
  return process.env.NODE_ENV === "production" ? DEFAULT_POLL_MS : DEV_POLL_MS;
}

export type ExtensionStepHandler = (input: {
  image: { dataUrl: string; width: number; height: number };
  hotspot: Hotspot | null;
}) => void;

export function useExtensionCapture(
  sessionId: string | null,
  enabled: boolean,
  onStep: ExtensionStepHandler,
) {
  const lastAfterRef = useRef(0);
  const seenStepIdsRef = useRef(new Set<string>());
  const onStepRef = useRef(onStep);

  useEffect(() => {
    onStepRef.current = onStep;
  });

  useEffect(() => {
    if (!enabled || !sessionId) return;

    lastAfterRef.current = 0;
    seenStepIdsRef.current = new Set();

    let cancelled = false;

    const poll = async () => {
      try {
        const res = await fetch(
          `/api/extension/step?session=${encodeURIComponent(sessionId)}&after=${lastAfterRef.current}`,
        );
        const data = (await res.json()) as { steps?: ExtensionStepPayload[] };
        const steps = data.steps ?? [];
        for (const step of steps) {
          if (cancelled) return;
          lastAfterRef.current = Math.max(lastAfterRef.current, step.t);
          if (seenStepIdsRef.current.has(step.id)) continue;
          seenStepIdsRef.current.add(step.id);
          if (step.afterNavigation || !step.hotspot) continue;
          try {
            const compressed = await compressDataUrl(step.imageDataUrl);
            onStepRef.current({ image: compressed, hotspot: step.hotspot });
          } catch (err) {
            console.error("[stepguide] extension step compress failed", err);
          }
        }
      } catch (err) {
        console.error("[stepguide] extension poll failed", err);
      }
    };

    const pollMs = extensionPollMs();
    const id = window.setInterval(() => void poll(), pollMs);
    void poll();

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [enabled, sessionId]);
}