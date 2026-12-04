(function () {
  const HIGHLIGHT_PADDING_PX = 4;
  const CLICK_HOTSPOT_WIDTH = 8;
  const CLICK_HOTSPOT_HEIGHT = 6;

  function clamp(value, min, max) {
    if (!Number.isFinite(value)) return min;
    return Math.min(max, Math.max(min, value));
  }

  function clampRect(rect) {
    const x = clamp(rect.x, 0, 100);
    const y = clamp(rect.y, 0, 100);
    return {
      x,
      y,
      width: clamp(rect.width, 0, 100 - x),
      height: clamp(rect.height, 0, 100 - y),
    };
  }

  function pickHighlightElement(target, clientX, clientY) {
    let el = target instanceof Element ? target : null;
    if (!el) {
      el = document.elementFromPoint(clientX, clientY);
    }
    if (!(el instanceof Element)) return null;

    const tagMatch = el.closest(
      "button, a, label, summary, input[type='button'], input[type='submit'], input[type='checkbox'], input[type='radio']",
    );
    if (tagMatch instanceof Element) return tagMatch;

    const roleMatch = el.closest(
      [
        "button",
        "tab",
        "menuitem",
        "option",
        "link",
        "switch",
        "checkbox",
        "radio",
        "treeitem",
        "menuitemcheckbox",
        "menuitemradio",
      ]
        .map((r) => `[role='${r}']`)
        .join(", "),
    );
    if (roleMatch instanceof Element) return roleMatch;

    const row = el.closest("li, [role='listitem'], [role='row']");
    if (row instanceof Element) {
      const r = row.getBoundingClientRect();
      if (r.width > 48 && r.height > 18) return row;
    }

    let cur = el;
    const vw = window.innerWidth;
    for (let depth = 0; depth < 8 && cur; depth++) {
      const style = window.getComputedStyle(cur);
      const r = cur.getBoundingClientRect();
      const clickable =
        style.cursor === "pointer" ||
        cur.hasAttribute("tabindex") ||
        cur.getAttribute("role") === "button";
      if (
        clickable &&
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

  function measureHighlightElement(el) {
    const r = el.getBoundingClientRect();
    if (!Number.isFinite(r.width) || !Number.isFinite(r.height)) return null;
    if (r.width < 2 || r.height < 2) return null;
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }

  function measureAtClientPoint(clientX, clientY, target) {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const el = pickHighlightElement(target ?? null, clientX, clientY);
    const elementRect = el ? measureHighlightElement(el) : null;
    return { elementRect, viewportWidth, viewportHeight };
  }

  function viewportRectToHotspot(
    rect,
    viewportWidth,
    viewportHeight,
    paddingPx = HIGHLIGHT_PADDING_PX,
  ) {
    const pad = paddingPx;
    const left = rect.left - pad;
    const top = rect.top - pad;
    const width = rect.width + pad * 2;
    const height = rect.height + pad * 2;
    return clampRect({
      x: (left / viewportWidth) * 100,
      y: (top / viewportHeight) * 100,
      width: (width / viewportWidth) * 100,
      height: (height / viewportHeight) * 100,
    });
  }

  function clickPointFallbackHotspot(
    clientX,
    clientY,
    viewportWidth,
    viewportHeight,
  ) {
    const cx = (clientX / viewportWidth) * 100;
    const cy = (clientY / viewportHeight) * 100;
    return clampRect({
      x: cx - CLICK_HOTSPOT_WIDTH / 2,
      y: cy - CLICK_HOTSPOT_HEIGHT / 2,
      width: CLICK_HOTSPOT_WIDTH,
      height: CLICK_HOTSPOT_HEIGHT,
    });
  }

  function hotspotFromClickPayload(click) {
    const vw = click.viewportWidth;
    const vh = click.viewportHeight;
    if (click.elementRect && vw > 0 && vh > 0) {
      return viewportRectToHotspot(click.elementRect, vw, vh);
    }
    return clickPointFallbackHotspot(click.clientX, click.clientY, vw, vh);
  }

  globalThis.StepGuideHighlight = {
    pickHighlightElement,
    measureAtClientPoint,
    viewportRectToHotspot,
    clickPointFallbackHotspot,
    hotspotFromClickPayload,
  };
})();