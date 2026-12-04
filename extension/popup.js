const $ = (id) => document.getElementById(id);

function isCapturableDemoUrl(url) {
  if (!url) return false;
  const lower = url.toLowerCase();
  if (
    lower.startsWith("chrome://") ||
    lower.startsWith("chrome-extension://") ||
    lower.startsWith("edge://") ||
    lower.startsWith("about:")
  ) {
    return false;
  }
  return lower.startsWith("http://") || lower.startsWith("https://");
}

function isStepGuideAppUrl(url, origin) {
  try {
    const page = new URL(url);
    const base = new URL(origin);
    if (page.origin !== base.origin) return false;
    const p = page.pathname;
    return (
      p.startsWith("/record") ||
      p.startsWith("/edit") ||
      p.startsWith("/play")
    );
  } catch {
    return false;
  }
}

async function refreshStatus() {
  const session = await chrome.storage.session.get([
    "recording",
    "capturedTabId",
    "relayOrigin",
  ]);
  const recording = Boolean(session.recording);
  $("openSteps").hidden = !recording;
  if (recording) {
    $("status").textContent =
      "녹화 중입니다. 이 탭을 클릭하면 스텝이 추가됩니다. 스텝 목록은 StepGuide 탭에서 확인하세요.";
    $("start").disabled = true;
    $("stop").disabled = false;
  } else {
    $("status").textContent = "데모 탭에서 「녹화 시작」을 누르세요.";
    $("start").disabled = false;
    $("stop").disabled = true;
  }
}

$("start").addEventListener("click", async () => {
  const relayOrigin = $("origin").value.trim().replace(/\/$/, "");
  if (!relayOrigin) {
    $("status").textContent = "StepGuide 주소를 입력하세요.";
    return;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    $("status").textContent = "활성 탭을 찾을 수 없습니다.";
    return;
  }

  if (tab.url && !isCapturableDemoUrl(tab.url)) {
    $("status").textContent =
      "chrome:// 또는 확장 페이지에서는 시작할 수 없습니다. Gemini 등 https:// 일반 웹 탭에서 여세요.";
    return;
  }

  if (tab.url && isStepGuideAppUrl(tab.url, relayOrigin)) {
    $("status").textContent =
      "StepGuide /record가 아닌, 데모할 사이트 탭에서 시작하세요.";
    return;
  }

  const sessionId = crypto.randomUUID();
  await chrome.storage.local.set({ relayOrigin });

  try {
    const res = await chrome.runtime.sendMessage({
      type: "START_RECORDING",
      sessionId,
      relayOrigin,
      capturedTabId: tab.id,
      stepguideOrigin: relayOrigin,
    });
    if (!res?.ok) {
      $("status").textContent =
        res?.error ||
        "녹화를 시작하지 못했습니다. npm run dev 와 데모 탭(http/https)을 확인하세요.";
      return;
    }
    await refreshStatus();
  } catch {
    $("status").textContent =
      "녹화를 시작하지 못했습니다. StepGuide(dev 서버)가 실행 중인지 확인하세요.";
  }
});

$("stop").addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "STOP_RECORDING" });
  await refreshStatus();
});

$("openSteps").addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "FOCUS_RECORD_TAB" });
});

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "RECORDING_STATE") void refreshStatus();
});

void (async () => {
  const stored = await chrome.storage.local.get(["relayOrigin"]);
  if (stored.relayOrigin) $("origin").value = stored.relayOrigin;
  await refreshStatus();
})();