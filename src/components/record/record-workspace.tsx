"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRightIcon,
  ImagePlusIcon,
  MonitorPlayIcon,
  PuzzleIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useClickRelay } from "@/hooks/use-click-relay";
import { useExtensionCapture } from "@/hooks/use-extension-capture";
import { usePasteImages } from "@/hooks/use-paste-drop";
import {
  DEFAULT_SENSITIVITY,
  useScreenCapture,
} from "@/hooks/use-screen-capture";
import { clickToHotspot, type ClickPayload } from "@/lib/click-relay";
import { compressImageFile, type CompressedImage } from "@/lib/imageUtils";
import { createId } from "@/lib/id";
import { useTutorialStore } from "@/store/useTutorialStore";
import type { Hotspot } from "@/types/tutorial";

import { DraftStrip, type DraftStep } from "./draft-strip";
import { ExtensionRecorder } from "./extension-recorder";
import { PasteDropZone } from "./paste-drop-zone";
import { ScreenRecorder } from "./screen-recorder";

const DEFAULT_SENSITIVITY_PERCENT = Math.round(DEFAULT_SENSITIVITY * 100);
const CAPTURE_AFTER_CLICK_MS = 450;
const MIN_CLICK_CAPTURE_INTERVAL_MS = 600;

type RecordTab = "extension" | "screen" | "upload";

function initialTabFromSearch(params: URLSearchParams): RecordTab {
  const mode = params.get("mode");
  if (mode === "upload") return "upload";
  if (mode === "screen") return "screen";
  return "extension";
}

export function RecordWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<RecordTab>("extension");

  const sessionFromUrl = searchParams.get("session")?.trim() ?? "";
  const autolisten = searchParams.get("autolisten") === "1";

  const [extensionSessionId, setExtensionSessionId] = useState(() =>
    sessionFromUrl || createId(),
  );
  const extensionListening = autolisten || Boolean(sessionFromUrl);

  useEffect(() => {
    if (sessionFromUrl) setExtensionSessionId(sessionFromUrl);
  }, [sessionFromUrl]);

  useEffect(() => {
    setTab(initialTabFromSearch(searchParams));
  }, [searchParams]);

  const createTutorial = useTutorialStore((s) => s.createTutorial);

  const [draftSteps, setDraftSteps] = useState<DraftStep[]>([]);
  const [sensitivityPercent, setSensitivityPercent] = useState(
    DEFAULT_SENSITIVITY_PERCENT,
  );
  const [processingCount, setProcessingCount] = useState(0);
  const [clickRelayEnabled, setClickRelayEnabled] = useState(true);

  const pendingHotspotRef = useRef<Hotspot | null>(null);
  const clickCaptureTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const lastClickCaptureAtRef = useRef(0);
  const captureNowRef = useRef<(() => void) | null>(null);
  const recordingRef = useRef(false);

  const appendImages = useCallback(
    (images: CompressedImage[], hotspot?: Hotspot | null) => {
      if (images.length === 0) return;
      setDraftSteps((prev) => [
        ...prev,
        ...images.map((image, index) => ({
          id: createId(),
          imageDataUrl: image.dataUrl,
          imageWidth: image.width,
          imageHeight: image.height,
          hotspot: index === 0 ? (hotspot ?? null) : null,
        })),
      ]);
    },
    [],
  );

  useExtensionCapture(
    extensionSessionId,
    tab === "extension" && extensionListening,
    useCallback(
      ({ image, hotspot }) => {
        appendImages([image], hotspot);
      },
      [appendImages],
    ),
  );

  const handleRelayClick = useCallback(
    (payload: ClickPayload) => {
      if (!recordingRef.current || !clickRelayEnabled) return;

      const now = Date.now();
      if (now - lastClickCaptureAtRef.current < MIN_CLICK_CAPTURE_INTERVAL_MS) {
        return;
      }

      pendingHotspotRef.current = clickToHotspot(payload);

      if (clickCaptureTimerRef.current) {
        clearTimeout(clickCaptureTimerRef.current);
      }
      clickCaptureTimerRef.current = setTimeout(() => {
        lastClickCaptureAtRef.current = Date.now();
        captureNowRef.current?.();
      }, CAPTURE_AFTER_CLICK_MS);
    },
    [clickRelayEnabled],
  );

  const clickRelay = useClickRelay(
    tab === "screen" && clickRelayEnabled,
    handleRelayClick,
  );

  const consumeHotspotRef = useRef<(() => Hotspot | null) | null>(null);
  consumeHotspotRef.current = clickRelay.consumeHotspot;

  const capture = useScreenCapture(
    useCallback(
      (image: CompressedImage, hotspot: Hotspot | null) =>
        appendImages([image], hotspot),
      [appendImages],
    ),
    sensitivityPercent / 100,
    consumeHotspotRef,
    {
      autoCaptureOnChange: !clickRelayEnabled,
      pendingHotspotRef,
    },
  );

  captureNowRef.current = capture.captureNow;
  recordingRef.current = capture.status === "recording";

  useEffect(() => {
    return () => {
      if (clickCaptureTimerRef.current) {
        clearTimeout(clickCaptureTimerRef.current);
      }
    };
  }, []);

  const handleFiles = useCallback(
    async (files: File[]) => {
      setProcessingCount((n) => n + 1);
      const images: CompressedImage[] = [];
      let failed = 0;
      for (const file of files) {
        try {
          images.push(await compressImageFile(file));
        } catch (err) {
          console.error("[stepguide] image compression failed", err);
          failed++;
        }
      }
      appendImages(images, null);
      setProcessingCount((n) => n - 1);
      if (failed > 0) toast.error(`이미지 ${failed}장을 읽지 못했습니다.`);
    },
    [appendImages],
  );

  usePasteImages(handleFiles);

  const canEdit = draftSteps.length > 0;

  const goToEditor = useCallback(() => {
    capture.stop();
    const id = createTutorial({
      steps: draftSteps.map((step) => ({
        imageDataUrl: step.imageDataUrl,
        imageWidth: step.imageWidth,
        imageHeight: step.imageHeight,
        hotspot: step.hotspot ?? undefined,
      })),
    });
    router.push(`/edit/${id}`);
  }, [capture, createTutorial, draftSteps, router]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">스텝 캡처</h1>
          <p className="text-sm text-muted-foreground">
            확장 프로그램 탭에서 iorad처럼 클릭마다 스텝·핫스팟을 받을 수
            있습니다.
          </p>
        </div>
        {canEdit ? (
          <Button onClick={goToEditor}>
            편집기로 이동
            <ArrowRightIcon />
          </Button>
        ) : (
          <Button disabled>
            편집기로 이동
            <ArrowRightIcon />
          </Button>
        )}
      </div>

      <Tabs
        value={tab}
        onValueChange={(value) => {
          if (value === "extension" || value === "screen" || value === "upload") {
            setTab(value);
          }
        }}
      >
        <TabsList>
          <TabsTrigger value="extension">
            <PuzzleIcon />
            확장 녹화
          </TabsTrigger>
          <TabsTrigger value="screen">
            <MonitorPlayIcon />
            화면 녹화 (레거시)
          </TabsTrigger>
          <TabsTrigger value="upload">
            <ImagePlusIcon />
            이미지 추가
          </TabsTrigger>
        </TabsList>
        <TabsContent value="extension" className="pt-2">
          <ExtensionRecorder
            linked={extensionListening}
            stepCount={draftSteps.length}
          />
        </TabsContent>
        <TabsContent value="screen" className="pt-2">
          <ScreenRecorder
            status={capture.status}
            error={capture.error}
            sensitivityPercent={sensitivityPercent}
            onSensitivityChange={setSensitivityPercent}
            clickRelayEnabled={clickRelayEnabled}
            onClickRelayChange={setClickRelayEnabled}
            relaySessionId={clickRelay.sessionId}
            onStart={capture.start}
            onStop={capture.stop}
            onCaptureNow={capture.captureNow}
          />
        </TabsContent>
        <TabsContent value="upload" className="pt-2">
          <PasteDropZone onFiles={handleFiles} processing={processingCount > 0} />
        </TabsContent>
      </Tabs>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold tracking-tight">
          캡처 미리보기{" "}
          <span className="text-muted-foreground">{draftSteps.length}</span>
        </h2>
        <DraftStrip
          steps={draftSteps}
          onRemove={(stepId) =>
            setDraftSteps((prev) => prev.filter((s) => s.id !== stepId))
          }
        />
      </section>
    </div>
  );
}