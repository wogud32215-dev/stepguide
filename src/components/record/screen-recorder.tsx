"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  CameraIcon,
  CircleStopIcon,
  CopyIcon,
  MonitorPlayIcon,
  MousePointerClickIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { insecureContextHint } from "@/lib/display-capture";
import type { ScreenCaptureStatus } from "@/hooks/use-screen-capture";

function useInsecureContextHint(): string | null {
  return useSyncExternalStore(
    () => () => {},
    () => insecureContextHint(),
    () => null,
  );
}

interface ScreenRecorderProps {
  status: ScreenCaptureStatus;
  error: string | null;
  sensitivityPercent: number;
  onSensitivityChange: (percent: number) => void;
  clickRelayEnabled: boolean;
  onClickRelayChange: (enabled: boolean) => void;
  relaySessionId: string | null;
  onStart: () => void;
  onStop: () => void;
  onCaptureNow: () => void;
}

function buildBookmarklet(sessionId: string, origin: string): string {
  const q = new URLSearchParams({
    stepguide_relay: sessionId,
    stepguide_origin: origin,
  });
  const src = `${origin}/stepguide-relay.js?${q.toString()}`;
  return `javascript:(function(){var s=document.createElement('script');s.src=${JSON.stringify(src)};document.head.appendChild(s);})();`;
}

export function ScreenRecorder({
  status,
  error,
  sensitivityPercent,
  onSensitivityChange,
  clickRelayEnabled,
  onClickRelayChange,
  relaySessionId,
  onStart,
  onStop,
  onCaptureNow,
}: ScreenRecorderProps) {
  const recording = status === "recording";
  const contextWarning = useInsecureContextHint();

  const copyBookmarklet = useCallback(() => {
    if (!relaySessionId || typeof window === "undefined") return;
    const code = buildBookmarklet(relaySessionId, window.location.origin);
    void navigator.clipboard.writeText(code).then(() => {
      toast.success("다른 도메인 탭용 북마클릿을 복사했습니다.");
    });
  }, [relaySessionId]);

  return (
    <div className="flex flex-col gap-4 rounded-xl p-6 ring-1 ring-foreground/10">
      {contextWarning && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-950 dark:text-amber-100">
          {contextWarning}
        </p>
      )}
      {recording ? (
        <div className="flex items-center gap-2 font-medium">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-red-500" />
          </span>
          녹화 중
        </div>
      ) : (
        <div className="font-medium">브라우저 화면 녹화</div>
      )}

      <p className="text-sm text-muted-foreground">
        {recording
          ? clickRelayEnabled
            ? "공유한 탭에서 클릭할 때마다 스텝이 추가되고, 클릭한 위치에 핫스팟이 붙습니다. (화면 변화만으로는 캡처되지 않습니다.)"
            : "화면 변화가 민감도를 넘으면 자동 캡처됩니다. 클릭 위치는 기록되지 않습니다."
          : "공유할 탭은 StepGuide가 아닌 데모할 탭이어야 합니다. 같은 주소(localhost 등) 탭은 자동, 다른 사이트는 북마클릿이 필요합니다."}
      </p>

      <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 px-3 py-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            className="size-4 rounded border-input"
            checked={clickRelayEnabled}
            onChange={(e) => onClickRelayChange(e.target.checked)}
          />
          <MousePointerClickIcon className="size-4 text-primary" />
          클릭 위치 자동 기록 (Hotspot)
        </label>
        <p className="text-xs text-muted-foreground">
          공유하는 탭이 StepGuide와 <strong>같은 주소(예: localhost)</strong>
          이면 추가 설정 없이 동작합니다. 외부 사이트는 녹화 중 북마클릿을 데모
          탭에서 실행하세요.
        </p>
        {clickRelayEnabled && relaySessionId && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-fit"
            onClick={copyBookmarklet}
          >
            <CopyIcon />
            외부 사이트용 북마클릿 복사
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">
            변화 민감도{clickRelayEnabled ? " (클릭 모드에서는 미사용)" : ""}
          </span>
          <span className="tabular-nums text-muted-foreground">
            {sensitivityPercent}%
          </span>
        </div>
        <Slider
          min={2}
          max={20}
          step={1}
          value={[sensitivityPercent]}
          disabled={clickRelayEnabled}
          onValueChange={(v) => {
            const next = Array.isArray(v) ? v[0] : v;
            if (typeof next === "number") onSensitivityChange(next);
          }}
        />
        <p className="text-xs text-muted-foreground">
          낮을수록 작은 변화에도 캡처하고, 높을수록 큰 화면 전환만 캡처합니다.
        </p>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-wrap gap-2">
        {recording ? (
          <>
            <Button variant="outline" onClick={onCaptureNow}>
              <CameraIcon />
              현재 화면 즉시 캡처
            </Button>
            <Button variant="destructive" onClick={onStop}>
              <CircleStopIcon />
              녹화 중지
            </Button>
          </>
        ) : (
          <Button onClick={onStart} disabled={status === "starting"}>
            <MonitorPlayIcon />
            {status === "starting" ? "화면 선택 중..." : "녹화 시작"}
          </Button>
        )}
      </div>
    </div>
  );
}