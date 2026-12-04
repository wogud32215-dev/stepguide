"use client";

import { useEffect, useRef } from "react";

export function getImageFiles(data: DataTransfer | null): File[] {
  if (!data) return [];
  return Array.from(data.files).filter((file) => file.type.startsWith("image/"));
}

/** 페이지 어디서든 Ctrl+V로 붙여넣은 이미지 파일을 받는다. */
export function usePasteImages(onImages: (files: File[]) => void) {
  const callbackRef = useRef(onImages);
  useEffect(() => {
    callbackRef.current = onImages;
  });

  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      const files = getImageFiles(event.clipboardData);
      if (files.length === 0) return;
      event.preventDefault();
      callbackRef.current(files);
    }
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, []);
}
