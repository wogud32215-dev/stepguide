/**
 * 다른 도메인 탭에서 클릭을 StepGuide 녹화 탭으로 보낸다.
 */
(function stepguideRelayLoader(global) {
  function pickHighlightElement(target, clientX, clientY) {
    var el =
      target && target.closest ? target : global.document.elementFromPoint(clientX, clientY);
    if (!el || !el.closest) return null;

    var tagMatch = el.closest(
      "button, a, label, summary, input[type='button'], input[type='submit'], input[type='checkbox'], input[type='radio']",
    );
    if (tagMatch) return tagMatch;

    var roleMatch = el.closest(
      "[role='button'], [role='tab'], [role='menuitem'], [role='option'], [role='link'], [role='switch'], [role='listitem'], [role='row']",
    );
    if (roleMatch) return roleMatch;

    var row = el.closest("li, [role='listitem'], [role='row']");
    if (row) {
      var rr = row.getBoundingClientRect();
      if (rr.width > 48 && rr.height > 18) return row;
    }

    var cur = el;
    var vw = global.innerWidth;
    for (var depth = 0; depth < 8 && cur; depth++) {
      var style = global.getComputedStyle(cur);
      var r = cur.getBoundingClientRect();
      if (
        (style.cursor === "pointer" || cur.hasAttribute("tabindex")) &&
        r.width >= 24 &&
        r.height >= 18 &&
        r.width <= vw * 0.95
      ) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return el;
  }

  function measureAtClientPoint(clientX, clientY, target) {
    var highlight = pickHighlightElement(target, clientX, clientY);
    var elementRect = null;
    if (highlight) {
      var r = highlight.getBoundingClientRect();
      if (r.width >= 2 && r.height >= 2) {
        elementRect = {
          left: r.left,
          top: r.top,
          width: r.width,
          height: r.height,
        };
      }
    }
    return {
      elementRect: elementRect,
      viewportWidth: global.innerWidth,
      viewportHeight: global.innerHeight,
    };
  }

  function install(sessionId, relayOrigin) {
    if (!sessionId || !relayOrigin) return;
    if (global.__stepguideRelayInstalled) return;
    global.__stepguideRelayInstalled = true;

    global.addEventListener(
      "pointerdown",
      function (e) {
        if (e.button !== 0) return;
        var t = e.target;
        if (
          t &&
          t.closest &&
          t.closest(
            "textarea, select, input:not([type='checkbox']):not([type='radio']):not([type='button']):not([type='submit'])",
          )
        )
          return;

        var metrics = measureAtClientPoint(e.clientX, e.clientY, t);
        var payload = {
          sessionId: sessionId,
          clientX: e.clientX,
          clientY: e.clientY,
          viewportWidth: metrics.viewportWidth,
          viewportHeight: metrics.viewportHeight,
          elementRect: metrics.elementRect,
          t: Date.now(),
        };

        global
          .fetch(relayOrigin.replace(/\/$/, "") + "/api/click-relay", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            mode: "cors",
          })
          .catch(function () {});
      },
      true,
    );
  }

  var script = global.document && global.document.currentScript;
  var session = null;
  var origin = null;
  if (script && script.src) {
    try {
      var u = new URL(script.src, global.location.href);
      session = u.searchParams.get("stepguide_relay");
      origin = u.searchParams.get("stepguide_origin");
    } catch (_) {
      /* ignore */
    }
  }
  if (session && origin) install(session, origin);
})(typeof window !== "undefined" ? window : globalThis);