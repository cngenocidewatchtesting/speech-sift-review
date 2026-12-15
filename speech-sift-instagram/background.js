// Sends comment text to the detection tool and returns a simple result.
// Requests go from here (not the page) so Instagram's page rules don't block them.

const DEFAULTS = { endpoint: "", apiKey: "", threshold: 0.5 };

async function getSettings() {
  const stored = await chrome.storage.sync.get(DEFAULTS);
  return { ...DEFAULTS, ...stored };
}

// Turns whatever the detection tool returns into { flagged, score, label, reason }.
// Edit this if your API uses different field names.
const LABEL_NAMES = {
  incitement_to_genocide: "incitement to genocide",
  violent_threat: "violent threat",
  dehumanization: "dehumanization",
  hate_speech: "hate speech",
  genocide_denial_or_glorification: "genocide denial or glorification",
  not_violating: "not violating"
};

function normalise(data, threshold) {
  const score =
    typeof data.confidence === "number" ? data.confidence :
    typeof data.score === "number" ? data.score : null;

  const rawLabel = data.label || data.category || "";
  const label = LABEL_NAMES[rawLabel] || rawLabel.replace(/_/g, " ");
  const flagged =
    typeof data.flagged === "boolean" ? data.flagged :
    rawLabel ? rawLabel !== "not_violating" && rawLabel !== "none" :
    score !== null && score >= threshold;

  const target = data.target_group ? ` Target: ${data.target_group}.` : "";
  const context = data.is_counter_speech_or_reporting ? " Looks like counter-speech or reporting." : "";

  return {
    flagged,
    score,
    label,
    reason: `${data.short_reason || data.rationale || ""}${flagged ? target : context}`.trim()
  };
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== "check-text") return;

  (async () => {
    const { endpoint, apiKey, threshold } = await getSettings();
    if (!endpoint) {
      sendResponse({ error: "not-configured" });
      return;
    }
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(apiKey ? { "x-api-key": apiKey } : {})
        },
        body: JSON.stringify({ text: msg.text, platform: "instagram", source: "comment-draft" })
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        sendResponse({ error: body?.error ? `${res.status}: ${body.error}` : `HTTP ${res.status}` });
        return;
      }
      const data = await res.json();
      sendResponse({ result: normalise(data, Number(threshold) || 0.5) });
    } catch (e) {
      sendResponse({ error: String(e) });
    }
  })();

  return true; // keep the message channel open for the async reply
});

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
