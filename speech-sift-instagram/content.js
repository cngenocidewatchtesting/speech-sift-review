// Adds a "Check with Speech Sift" button under Instagram comment boxes.
// Checks run only when the button is clicked, because Speech Sift has a daily analysis budget.

const MIN_CHARS = 3;
const watched = new WeakSet();

function isCommentBox(el) {
  if (!el || !(el instanceof HTMLElement)) return false;
  const label = (el.getAttribute("aria-label") || el.getAttribute("placeholder") || "").toLowerCase();
  const isField = el.tagName === "TEXTAREA" || el.isContentEditable;
  return isField && (label.includes("comment") || label.includes("reply"));
}

function readText(el) {
  return el.tagName === "TEXTAREA" ? el.value : el.innerText;
}

function panelFor(el) {
  if (el.__siftPanel && document.body.contains(el.__siftPanel)) return el.__siftPanel;

  const panel = document.createElement("div");
  panel.className = "sift-panel";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "sift-button";
  button.textContent = "Check with Speech Sift";

  const result = document.createElement("div");
  result.className = "sift-badge";
  result.setAttribute("role", "status");
  result.setAttribute("aria-live", "polite");
  result.hidden = true;

  // Keep Instagram from treating the click as leaving or submitting the comment.
  button.addEventListener("mousedown", (e) => e.preventDefault());
  button.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    check(el);
  });

  panel.append(button, result);
  const anchor = el.closest("form") || el.parentElement;
  anchor.insertAdjacentElement("afterend", panel);
  el.__siftPanel = panel;
  return panel;
}

function show(el, state, text) {
  const panel = panelFor(el);
  const badge = panel.querySelector(".sift-badge");
  const button = panel.querySelector(".sift-button");
  badge.dataset.state = state;
  badge.textContent = text;
  badge.hidden = !text;
  button.disabled = state === "checking";
}

function check(el) {
  const text = readText(el).trim();
  if (text.length < MIN_CHARS) {
    show(el, "error", "Type a comment first.");
    return;
  }
  show(el, "checking", "Checking with Speech Sift…");
  chrome.runtime.sendMessage({ type: "check-text", text }, (reply) => {
    if (chrome.runtime.lastError || !reply) {
      show(el, "error", "Speech Sift couldn't check this comment.");
      return;
    }
    if (reply.error === "not-configured") {
      show(el, "error", "Speech Sift isn't set up yet. Click the extension icon to add the API address and key.");
      return;
    }
    if (reply.error) {
      show(el, "error", `Speech Sift couldn't check this comment (${reply.error}).`);
      return;
    }
    const r = reply.result;
    const pct = typeof r.score === "number" ? ` (${Math.round(r.score * 100)}% confidence)` : "";
    const why = r.reason ? ` ${r.reason}` : "";
    if (r.flagged) {
      show(el, "flagged", `⚠ Possible ${r.label}${pct}.${why}`);
    } else {
      show(el, "ok", `No violation detected${pct}.${why}`);
    }
  });
}

function watch(el) {
  if (watched.has(el)) return;
  watched.add(el);
  panelFor(el);
  // Clear an old result once the comment changes.
  el.addEventListener("input", () => {
    const badge = el.__siftPanel?.querySelector(".sift-badge");
    if (badge && !badge.hidden && badge.dataset.state !== "checking") {
      badge.hidden = true;
    }
  });
}

// Instagram loads comment boxes dynamically, so catch them when they are focused.
document.addEventListener(
  "focusin",
  (e) => {
    const el = e.target;
    if (isCommentBox(el)) watch(el);
  },
  true
);
