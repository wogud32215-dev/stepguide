importScripts("highlight-geometry.js");

function isCapturableDemoUrl(url) {
  if (!url) return false;
  const lower = url.toLowerCase();
  if (
    lower.startsWith("chrome://") ||
    lower.startsWith("chrome-extension://") ||
    lower.startsWith("edge://") ||
    lower.startsWith("about:") ||
    lower.startsWith("devtools://") ||
    lower.startsWith("view-source:")
  ) {
    return false;
  }
  return lower.startsWith("http://") || lower.startsWith("https://");
}

function isStepGuideUrl(url, stepguideOrigin) {
  try {
    const page = new URL(url);
    const base = new URL(stepguideOrigin);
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

const SAME_PAGE_SETTLE_MS = 400;
const MIN_GAP_BETWEEN_CAPTURES_MS = 300;
const CAPTURE_RETRY_ATTEMPTS = 3;
const MESSAGE_DEDUPE_MS = 120;

/** @type {Array<{ click: object, sender: chrome.runtime.MessageSender }>} */
const clickQueue = [];
let drainingQueue = false;

/** @type {Array<{ x: number, y: number, t: number }>} */
const recentMessages = [];

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function clickKeyFromPayload(click) {
  return `${click.t}:${Math.round(click.clientX)}:${Math.round(click.clientY)}`;
}

/** 동일 pointer 이벤트의 중복 메시지만 제거 */
function isDuplicateMessage(click) {
  for (const r of recentMessages) {
    if (
      Math.abs(click.clientX - r.x) <= 5 &&
      Math.abs(click.clientY - r.y) <= 5 &&
      Math.abs(click.t - r.t) < MESSAGE_DEDUPE_MS
    ) {
      return true;
    }
  }
  recentMessages.push({ x: click.clientX, y: click.clientY, t: click.t });
  while (recentMessages.length > 40) recentMessages.shift();
  return false;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "START_RECORDING") {
    void startRecording(message)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err?.message ?? err) }));
    return true;
  }
  if (message.type === "STOP_RECORDING") {
    void stopRecording().then(() => sendResponse({ ok: true }));
    return true;
  }
  if (message.type === "FOCUS_RECORD_TAB") {
    void focusRecordTab().then(() => sendResponse({ ok: true }));
    return true;
  }
  if (message.type === "GET_STATUS") {
    void chrome.storage.session.get(["recording", "sessionId", "capturedTabId"]).then(sendResponse);
    return true;
  }
  if (message.type === "CLICK") {
    void enqueueClick(message, sender).then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});

async function startRecording(config) {
  const { sessionId, relayOrigin, capturedTabId, stepguideOrigin } = config;
  if (!sessionId || !relayOrigin || !capturedTabId) {
    throw new Error("sessionId, relayOrigin, capturedTabId required");
  }

  const demoTab = await chrome.tabs.get(capturedTabId);
  if (!isCapturableDemoUrl(demoTab.url)) {
    throw new Error(
      "chrome:// 등 브라우저 내부 페이지는 녹화할 수 없습니다. 일반 웹사이트(예: https://gemini.google.com) 탭에서 시작하세요.",
    );
  }

  const origin = relayOrigin.replace(/\/$/, "");
  const guideOrigin = (stepguideOrigin || relayOrigin).replace(/\/$/, "");

  await chrome.storage.session.set({
    recording: true,
    sessionId,
    relayOrigin: origin,
    capturedTabId,
    stepguideOrigin: guideOrigin,
  });

  try {
    await chrome.scripting.unregisterContentScripts({ ids: ["stepguide-recorder"] });
  } catch {
    /* ignore */
  }

  await chrome.scripting.registerContentScripts([
    {
      id: "stepguide-recorder",
      matches: ["<all_urls>"],
      js: ["highlight-geometry.js", "content.js"],
      runAt: "document_start",
      allFrames: false,
      persistAcrossSessions: false,
    },
  ]);

  await openRecordTab(origin, sessionId);

  try {
    const ping = await chrome.scripting.executeScript({
      target: { tabId: capturedTabId },
      func: () => globalThis.__stepguideContentInstalled === true,
    });
    const installed = Boolean(ping?.[0]?.result);
    if (!installed) {
      await chrome.scripting.executeScript({
        target: { tabId: capturedTabId },
        files: ["highlight-geometry.js", "content.js"],
      });
    }
  } catch (err) {
    console.error("[StepGuide] content inject failed", err);
    throw err;
  }

  if (demoTab.windowId) {
    await chrome.tabs.update(capturedTabId, { active: true });
    await chrome.windows.update(demoTab.windowId, { focused: true });
  }
}

async function stopRecording() {
  await chrome.storage.session.set({ recording: false });
  clickQueue.length = 0;
  try {
    await chrome.scripting.unregisterContentScripts({ ids: ["stepguide-recorder"] });
  } catch {
    /* ignore */
  }
}

function hotspotFromClickMessage(click) {
  return globalThis.StepGuideHighlight.hotspotFromClickPayload(click);
}

async function enqueueClick(click, sender) {
  if (isDuplicateMessage(click)) return;
  clickQueue.push({ click, sender });
  await drainClickQueue();
}

async function drainClickQueue() {
  if (drainingQueue) return;
  drainingQueue = true;
  let lastCaptureFinishedAt = 0;

  try {
    while (clickQueue.length > 0) {
      const item = clickQueue.shift();
      const wait = lastCaptureFinishedAt + MIN_GAP_BETWEEN_CAPTURES_MS - Date.now();
      if (wait > 0) await delay(wait);
      await processClickItem(item);
      lastCaptureFinishedAt = Date.now();
    }
  } finally {
    drainingQueue = false;
    if (clickQueue.length > 0) {
      void drainClickQueue();
    }
  }
}

async function processClickItem(item, isRetry = false) {
  const { click, sender } = item;
  let tabId;
  let state;

  try {
    state = await chrome.storage.session.get([
      "recording",
      "sessionId",
      "relayOrigin",
      "stepguideOrigin",
    ]);
    if (!state.recording) return;

    tabId = sender.tab?.id;
    const tabUrl = sender.tab?.url;
    if (!tabId || !tabUrl || !isCapturableDemoUrl(tabUrl)) return;
    if (state.stepguideOrigin && isStepGuideUrl(tabUrl, state.stepguideOrigin)) {
      return;
    }

    await delay(SAME_PAGE_SETTLE_MS);
    const hotspot = hotspotFromClickMessage(click);
    if (!hotspot) return;

    const clickKey = clickKeyFromPayload(click);
    await sendCaptureStep(state, tabId, hotspot, clickKey);
    await notifyCaptureFeedback(tabId, click.clientX, click.clientY, "ok");
  } catch (err) {
    console.error("[StepGuide] capture failed", err);
    if (!isRetry) {
      try {
        await processClickItem(item, true);
        return;
      } catch (retryErr) {
        console.error("[StepGuide] capture retry failed", retryErr);
      }
    }
    if (tabId != null) {
      await notifyCaptureFeedback(tabId, click.clientX, click.clientY, "fail");
    }
  }
}

async function notifyCaptureFeedback(tabId, clientX, clientY, variant) {
  const type = variant === "fail" ? "CAPTURE_FAIL" : "CAPTURE_OK";
  try {
    await chrome.tabs.sendMessage(tabId, {
      type,
      clientX,
      clientY,
    });
  } catch {
    /* 탭 이동·스크립트 미주입 */
  }
}

async function sendCaptureStep(state, tabId, hotspot, clickKey) {
  const dataUrl = await captureTabImageWithRetry(tabId);
  const dimensions = await measureImage(dataUrl);
  await postStepWithRetry(state.relayOrigin, {
    sessionId: state.sessionId,
    t: Date.now(),
    clickKey,
    imageDataUrl: dataUrl,
    imageWidth: dimensions.width,
    imageHeight: dimensions.height,
    hotspot,
    afterNavigation: false,
  });
}

async function captureTabImageWithRetry(tabId) {
  let lastError;
  for (let attempt = 0; attempt < CAPTURE_RETRY_ATTEMPTS; attempt++) {
    try {
      if (attempt > 0) await delay(180 * attempt);
      return await captureTabImage(tabId);
    } catch (err) {
      lastError = err;
      console.warn("[StepGuide] capture attempt failed", attempt + 1, err);
    }
  }
  throw lastError ?? new Error("capture failed");
}

async function captureTabImage(tabId) {
  const tab = await chrome.tabs.get(tabId);
  if (!tab.url || !isCapturableDemoUrl(tab.url)) {
    throw new Error("non-capturable tab");
  }
  if (!tab.windowId) throw new Error("no window");

  const opts = { format: "jpeg", quality: 92 };

  if (chrome.tabs.captureTab) {
    try {
      return await chrome.tabs.captureTab(tabId, opts);
    } catch (err) {
      console.warn("[StepGuide] captureTab failed, trying visible tab", err);
    }
  }

  await chrome.tabs.update(tabId, { active: true });
  await chrome.windows.update(tab.windowId, { focused: true });
  await delay(200);

  return chrome.tabs.captureVisibleTab(tab.windowId, opts);
}

async function measureImage(dataUrl) {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const bitmap = await createImageBitmap(blob);
  try {
    return { width: bitmap.width, height: bitmap.height };
  } finally {
    bitmap.close();
  }
}

async function postStepWithRetry(relayOrigin, body) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${relayOrigin}/api/extension/step`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`POST failed: ${res.status}`);
      }
      return await res.json().catch(() => ({}));
    } catch (err) {
      lastError = err;
      await delay(200 * (attempt + 1));
    }
  }
  throw lastError ?? new Error("POST failed");
}

async function openRecordTab(origin, sessionId) {
  const recordUrl = `${origin}/record?mode=extension&session=${encodeURIComponent(sessionId)}&autolisten=1`;

  const patterns = [`${origin}/record*`, `${origin}/record/*`];
  let recordTabId = null;

  for (const pattern of patterns) {
    const found = await chrome.tabs.query({ url: pattern });
    if (found[0]?.id) {
      recordTabId = found[0].id;
      break;
    }
  }

  if (recordTabId) {
    await chrome.tabs.update(recordTabId, { url: recordUrl, active: false });
  } else {
    const created = await chrome.tabs.create({ url: recordUrl, active: false });
    recordTabId = created.id ?? null;
  }

  await chrome.storage.session.set({ recordTabId });
}

async function focusRecordTab() {
  const { recordTabId, relayOrigin, sessionId } = await chrome.storage.session.get([
    "recordTabId",
    "relayOrigin",
    "sessionId",
  ]);
  if (recordTabId) {
    try {
      await chrome.tabs.update(recordTabId, { active: true });
      return;
    } catch {
      /* tab closed */
    }
  }
  if (relayOrigin && sessionId) {
    await openRecordTab(relayOrigin, sessionId);
  }
}