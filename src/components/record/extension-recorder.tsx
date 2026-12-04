"use client";

import { Link2Icon, PuzzleIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";

interface ExtensionRecorderProps {
  linked: boolean;
  stepCount: number;
}

export function ExtensionRecorder({ linked, stepCount }: ExtensionRecorderProps) {
  return (
    <div className="flex flex-col gap-4 rounded-xl p-6 ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-center gap-2">
        <PuzzleIcon className="size-5 text-primary" />
        <span className="font-medium">확장 프로그램 녹화</span>
        <Badge variant={linked ? "default" : "secondary"} className="gap-1">
          <Link2Icon className="size-3" />
          {linked ? "확장과 연결됨" : "확장 대기 중"}
        </Badge>
      </div>

      <p className="text-sm text-muted-foreground">
        Chrome/Edge 확장만으로 녹화합니다. 데모할 <strong>사이트 탭</strong>에서
        확장 아이콘 → <strong>녹화 시작</strong>을 누르면 이 페이지가 자동으로
        열리고, 클릭마다 스텝·핫스팟이 아래 미리보기에 쌓입니다.
      </p>

      <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
        <li>
          <code className="text-xs">stepguide/extension</code>을 확장(개발자
          모드)으로 로드 (최초 1회)
        </li>
        <li>
          <code className="text-xs">npm run dev</code> 로 StepGuide 실행 (최초
          1회)
        </li>
        <li>데모 탭에서 확장 → 녹화 시작 → 클릭</li>
      </ol>

      {linked ? (
        <p className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
          수신 중 · 캡처된 스텝 {stepCount}개
        </p>
      ) : (
        <p className="rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground">
          확장에서 녹화를 시작하면 자동으로 연결됩니다. 세션 ID 복사는
          필요 없습니다.
        </p>
      )}

      <p className="text-xs text-muted-foreground">
        「화면 녹화 (레거시)」 탭은 화면 공유·북마클릿 방식입니다.
      </p>
    </div>
  );
}