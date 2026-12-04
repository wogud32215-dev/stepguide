"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

import {
  canProbeDisplayCapture,
  insecureContextHint,
  mapDisplayCaptureError,
} from "@/lib/display-capture";
import {
  compressImageSource,
  frameDiff,
  sampleFrame,
  type CompressedImage,
  type FrameSample,
} from "@/lib/imageUtils";
import type { Hotspot } from "@/types/tutorial";

export type CaptureListener = (
  image: CompressedImage,
  hotspot: Hotspot | null,
) => void;

const TICK_MS = 500;
const MIN_CAPTURE_INTERVAL_MS = 1000;

export const DEFAULT_SENSITIVITY = 0.07;

export type ScreenCaptureStatus = "idle" | "starting" | "recording";

interface Session {
  stream: MediaStream;
  video: HTMLVideoElement;
  sampleCanvas: HTMLCanvasElement;
  stopTicker: () => void;
  lastCaptureSample: FrameSample | null;
  lastCaptureAt: number;
}

function startTicker(intervalMs: number, onTick: () => void): () => void {
  try {
    const source = `let t;onmessage=(e)=>{clearInterval(t);if(e.data>0)t=setInterval(()=>postMessage(0),e.data)}`;
    const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    const worker = new Worker(url);
    worker.onmessage = onTick;
    worker.postMessage(intervalMs);
    return () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };
  } catch {
    const id = setInterval(onTick, intervalMs);
    return () => clearInterval(id);
  }
}

function waitForVideoReady(video: HTMLVideoElement): Promise<void> {
  if (video.videoWidth > 0 && video.videoHeight > 0) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const onReady = () => {
      cleanup();
      if (video.videoWidth > 0 && video.videoHeight > 0) resolve();
      else reject(new Error("video dimensions unavailable"));
    };
    const onError = () => {
      cleanup();
      reject(new Error("video load failed"));
    };
    const cleanup = () => {
      video.removeEventListener("loadeddata", onReady);
      video.removeEventListener("error", onError);
    };
    video.addEventListener("loadeddata", onReady);
    video.addEventListener("error", onError);
  });
}

export type ScreenCaptureOptions = {
  /** false면 화면 변화 자동 캡처를 끄고 클릭 등 수동·릴레이 트리거만 사용 */
  autoCaptureOnChange?: boolean;
  pendingHotspotRef?: RefObject<Hotspot | null>;
};

export function useScreenCapture(
  onCapture: CaptureListener,
  sensitivity: number,
  consumeHotspotRef?: RefObject<(() => Hotspot | null) | null>,
  options?: ScreenCaptureOptions,
) {
  const [status, setStatus] = useState<ScreenCaptureStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const onCaptureRef = useRef(onCapture);
  const sensitivityRef = useRef(sensitivity);
  const hotspotRef = consumeHotspotRef;
  const autoChangeRef = useRef(options?.autoCaptureOnChange ?? true);
  const pendingHotspotRef = options?.pendingHotspotRef;
  useEffect(() => {
    autoChangeRef.current = options?.autoCaptureOnChange ?? true;
  });

  useEffect(() => {
    onCaptureRef.current = onCapture;
  });
  useEffect(() => {
    sensitivityRef.current = sensitivity;
  });

  const stop = useCallback(() => {
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session) {
      session.stopTicker();
      session.stream.getTracks().forEach((track) => track.stop());
      session.video.srcObject = null;
      session.video.remove();
    }
    setStatus("idle");
  }, []);

  const captureFrame = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    const { video, sampleCanvas } = session;
    if (!video.videoWidth || !video.videoHeight) return;

    const sample = sampleFrame(
      video,
      video.videoWidth,
      video.videoHeight,
      sampleCanvas,
    );
    session.lastCaptureSample = sample;
    session.lastCaptureAt = performance.now();

    try {
      const hotspot =
        pendingHotspotRef?.current ??
        hotspotRef?.current?.() ??
        null;
      if (pendingHotspotRef) pendingHotspotRef.current = null;
      onCaptureRef.current(
        compressImageSource(video, video.videoWidth, video.videoHeight),
        hotspot,
      );
    } catch (err) {
      console.error("[stepguide] frame capture failed", err);
    }
  }, []);

  const tick = useCallback(() => {
    if (!autoChangeRef.current) return;
    const session = sessionRef.current;
    if (!session) return;
    const { video, sampleCanvas, lastCaptureSample } = session;
    if (!video.videoWidth || !video.videoHeight) return;

    const current = sampleFrame(
      video,
      video.videoWidth,
      video.videoHeight,
      sampleCanvas,
    );
    if (!current || !lastCaptureSample) return;

    const now = performance.now();
    const diff = frameDiff(lastCaptureSample, current);
    if (
      diff >= sensitivityRef.current &&
      now - session.lastCaptureAt >= MIN_CAPTURE_INTERVAL_MS
    ) {
      captureFrame();
    }
  }, [captureFrame]);

  const start = useCallback(async () => {
    if (sessionRef.current) return;
    setError(null);

    const contextHint = insecureContextHint();
    if (contextHint) {
      setError(contextHint);
      return;
    }

    if (!canProbeDisplayCapture()) {
      setError(
        "이 브라우저는 화면 녹화(getDisplayMedia)를 지원하지 않습니다. Chrome·Edge 최신 버전을 사용해 주세요.",
      );
      return;
    }

    setStatus("starting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
    } catch (err) {
      setStatus("idle");
      const message = mapDisplayCaptureError(err);
      if (message) setError(message);
      console.warn("[stepguide] getDisplayMedia failed", err);
      return;
    }

    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("aria-hidden", "true");
    video.style.cssText = "position:fixed;width:0;height:0;opacity:0;pointer-events:none";
    document.body.appendChild(video);
    video.srcObject = stream;

    try {
      await video.play();
      await waitForVideoReady(video);
    } catch {
      stream.getTracks().forEach((track) => track.stop());
      video.remove();
      setStatus("idle");
      setError("화면 영상을 재생하지 못했습니다.");
      return;
    }

    const session: Session = {
      stream,
      video,
      sampleCanvas: document.createElement("canvas"),
      stopTicker: () => {},
      lastCaptureSample: null,
      lastCaptureAt: 0,
    };
    sessionRef.current = session;

    if (autoChangeRef.current) {
      captureFrame();
    }

    session.stopTicker = startTicker(TICK_MS, tick);

    const track = stream.getVideoTracks()[0];
    track?.addEventListener("ended", () => {
      video.remove();
      stop();
    });

    setStatus("recording");
  }, [stop, tick, captureFrame]);

  const captureNow = useCallback(() => captureFrame(), [captureFrame]);

  useEffect(() => {
    return () => {
      const session = sessionRef.current;
      if (session?.video.parentNode) {
        session.video.remove();
      }
      stop();
    };
  }, [stop]);

  return { status, error, start, stop, captureNow };
}