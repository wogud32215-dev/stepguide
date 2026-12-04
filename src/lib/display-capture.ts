/** getDisplayMedia는 HTTPS·localhost 등 보안 컨텍스트에서만 동작한다. */
export function isDisplayCaptureContext(): boolean {
  return typeof window !== "undefined" && window.isSecureContext;
}

export function canProbeDisplayCapture(): boolean {
  return (
    isDisplayCaptureContext() &&
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getDisplayMedia === "function"
  );
}

/** 공유 대화상자 없이 바로 실패하는 환경(IDE 미리보기 등)에 쓰는 안내 문구. */
export function insecureContextHint(): string | null {
  if (typeof window === "undefined" || window.isSecureContext) return null;
  const { protocol, host } = window.location;
  if (protocol === "http:" && host !== "localhost" && !host.startsWith("127.0.0.1")) {
    return `현재 주소(${host})는 보안 연결이 아니어서 화면 공유 API가 비활성화됩니다. http://localhost:3000 같은 주소로 열어 주세요.`;
  }
  return "이 페이지는 보안 컨텍스트가 아니어서 화면 공유를 사용할 수 없습니다.";
}

export function mapDisplayCaptureError(err: unknown): string | null {
  const name =
    err instanceof DOMException
      ? err.name
      : err instanceof Error && "name" in err
        ? String((err as Error & { name: string }).name)
        : "";

  if (name === "NotAllowedError" || name === "AbortError") {
    return null;
  }

  if (name === "NotSupportedError") {
    return "이 브라우저·창에서는 화면 공유가 지원되지 않습니다. Chrome 또는 Edge로 http://localhost:3000/record 를 직접 열어 주세요. (Cursor·IDE 내장 미리보기는 보통 불가)";
  }

  if (name === "NotReadableError") {
    return "화면을 읽을 수 없습니다. 다른 앱이 화면을 점유 중이거나 브라우저 설정에서 화면 캡처가 차단되었을 수 있습니다.";
  }

  const msg = err instanceof Error ? err.message : "";
  return msg
    ? `화면 공유를 시작하지 못했습니다. (${name || "Error"}: ${msg})`
    : "화면 공유를 시작하지 못했습니다.";
}