"use client";

import { useRef, useState } from "react";
import { ImagePlusIcon, Loader2Icon } from "lucide-react";

import { cn } from "@/lib/utils";
import { getImageFiles } from "@/hooks/use-paste-drop";

interface PasteDropZoneProps {
  onFiles: (files: File[]) => void;
  processing: boolean;
}

export function PasteDropZone({ onFiles, processing }: PasteDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const files = getImageFiles(e.dataTransfer);
        if (files.length > 0) onFiles(files);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        dragging ? "border-primary bg-primary/5" : "hover:bg-muted/50",
      )}
    >
      {processing ? (
        <Loader2Icon className="size-8 animate-spin text-muted-foreground" />
      ) : (
        <ImagePlusIcon className="size-8 text-muted-foreground" />
      )}
      <div className="flex flex-col gap-1">
        <span className="font-medium">
          {processing ? "이미지 처리 중..." : "이미지를 여기에 끌어다 놓거나 클릭해서 선택"}
        </span>
        <span className="text-sm text-muted-foreground">
          페이지 어디서든 Ctrl+V로 스크린샷을 붙여넣을 수도 있습니다. 여러 장을 한 번에 추가할 수 있습니다.
        </span>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length > 0) onFiles(files);
        }}
      />
    </div>
  );
}
