(function () {
  if (window !== window.top) return;
  if (globalThis.__stepguideContentInstalled === true) return;
  globalThis.__stepguideContentInstalled = true;

  let lastSent = { t: 0, x: -1, y: -1 };

  const INPUT_IGNORE =
    "textarea, select, input:not([type='checkbox']):not([type='radio']):not([type='button']):not([type='submit']), [contenteditable='true']";

  const OVERLAY_STYLE = `
    @keyframes stepguide-pop {
      0% { opacity: 0; transform: translate(-50%, -50%) scale(0.75); }
      18% { opacity: 1; transform: translate(-50%, -50%) scale(1.05); }
      100% { opacity: 0; transform: translate(-50%, -50%) scale(1); }
    }
    .stepguide-capture-toast {
      position: fixed;
      z-index: 2147483646;
      pointer-events: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      animation: stepguide-pop 0.85s ease forwards;
      font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    }
    .stepguide-capture-toast__ring {
      width: 40px;
      height: 40px;
      border-radius: 9999px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 16px rgba(0,0,0,0.18);
    }
    .stepguide-capture-toast--ok .stepguide-capture-toast__ring {
      background: #16a34a;
      color: #fff;
    }
    .stepguide-capture-toast--fail .stepguide-capture-toast__ring {
      background: #dc2626;
      color: #fff;
    }
    .stepguide-capture-toast__label {
      font-size: 12px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 6px;
      background: rgba(0,0,0,0.72);
      color: #fff;
      white-space: nowrap;
    }
  `;

  function ensureOverlayStyles() {
    if (document.getElementById("stepguide-overlay-style")) return;
    const el = document.createElement("style");
    el.id = "stepguide-overlay-style";
    el.textContent = OVERLAY_STYLE;
    (document.head || document.documentElement).appendChild(el);
  }

  function showCaptureToast(clientX, clientY, variant) {
    ensureOverlayStyles();
    const root = document.createElement("div");
    root.className = `stepguide-capture-toast stepguide-capture-toast--${variant === "fail" ? "fail" : "ok"}`;
    root.style.left = `${clientX}px`;
    root.style.top = `${clientY}px`;

    const ring = document.createElement("div");
    ring.className = "stepguide-capture-toast__ring";
    ring.textContent = variant === "fail" ? "✕" : "✓";

    const label = document.createElement("span");
    label.className = "stepguide-capture-toast__label";
    label.textContent = variant === "fail" ? "캡처 실패" : "캡처 완료";

    root.append(ring, label);
    document.documentElement.appendChild(root);
    window.setTimeout(() => root.remove(), 900);
  }

  function shouldIgnoreTarget(target) {
    if (!(target instanceof Element)) return false;
    return Boolean(target.closest(INPUT_IGNORE));
  }

  function safeSendMessage(payload) {
    try {
      if (!chrome.runtime?.id) return;
      chrome.runtime.sendMessage(payload, () => {
        void chrome.runtime.lastError;
      });
    } catch {
      /* 확장 재로드 후: 페이지 새로고침 필요 */
    }
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "CAPTURE_OK") {
      showCaptureToast(message.clientX, message.clientY, "ok");
    } else if (message.type === "CAPTURE_FAIL") {
      showCaptureToast(message.clientX, message.clientY, "fail");
    }
  });

  window.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0) return;
      if (shouldIgnoreTarget(e.target)) return;

      const now = Date.now();
      const sameSpot =
        Math.abs(e.clientX - lastSent.x) < 6 &&
        Math.abs(e.clientY - lastSent.y) < 6 &&
        now - lastSent.t < 450;
      if (sameSpot) return;
      lastSent = { t: now, x: e.clientX, y: e.clientY };

      const metrics =
        globalThis.StepGuideHighlight?.measureAtClientPoint(
          e.clientX,
          e.clientY,
          e.target,
        ) ?? {
          elementRect: null,
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
        };

      safeSendMessage({
        type: "CLICK",
        clientX: e.clientX,
        clientY: e.clientY,
        viewportWidth: metrics.viewportWidth,
        viewportHeight: metrics.viewportHeight,
        elementRect: metrics.elementRect,
        t: now,
      });
    },
    true,
  );
})();