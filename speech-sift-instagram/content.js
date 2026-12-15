// Watches Instagram comment boxes and checks the text as the person types.

const DEBOUNCE_MS = 700;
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

function badgeFor(el) {
  let badge = el.__siftBadge;
  if (badge && document.body.contains(badge)) return badge;
  badge = document.createElement("div");
  badge.className = "sift-badge";
  badge.setAttribute("role", "status");
  badge.setAttribute("aria-live", "polite");
  const anchor = el.closest("form") || el.parentElement;
  anchor.insertAdjacentElement("afterend", badge);
  el.__siftBadge = badge;
  return badge;
}

function show(el, state, text) {
  const badge = badgeFor(el);
  badge.dataset.state = state;
  badge.textContent = text;
  badge.hidden = !text;
}

function check(el) {
  const text = readText(el).trim();
  if (text.length < MIN_CHARS) {
    show(el, "idle", "");
    return;
  }
  show(el, "checking", "Checking with Speech Sift…");
  chrome.runtime.sendMessage({ type: "check-text", text }, (reply) => {
    if (chrome.runtime.lastError || !reply) {
      show(el, "error", "Speech Sift couldn't check this comment.");
      return;
    }
    if (reply.error === "not-configured") {
      show(el, "error", "Speech Sift isn't set up yet. Click the extension icon to add your detection tool's address.");
      return;
    }
    if (reply.error) {
      show(el, "error", `Speech Sift couldn't check this comment (${reply.error}).`);
      return;
    }
    const r = reply.result;
    const pct = typeof r.score === "number" ? ` (${Math.round(r.score * 100)}%)` : "";
    if (r.flagged) {
      const why = r.reason ? ` ${r.reason}` : "";
      show(el, "flagged", `⚠ This may be hate speech${r.label ? `: ${r.label}` : ""}${pct}.${why}`);
    } else {
      show(el, "ok", `No hate speech detected${pct}.`);
    }
  });
}

function watch(el) {
  if (watched.has(el)) return;
  watched.add(el);
  let timer;
  el.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => check(el), DEBOUNCE_MS);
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
