// Sends comment text to the detection tool and returns a simple result.
// Requests go from here (not the page) so Instagram's page rules don't block them.

const DEFAULTS = { endpoint: "", apiKey: "", threshold: 0.5 };

async function getSettings() {
  const stored = await chrome.storage.sync.get(DEFAULTS);
  return { ...DEFAULTS, ...stored };
}

// Turns whatever the detection tool returns into { flagged, score, label, reason }.
// Edit this if your API uses different field names.
function normalise(data, threshold) {
  const score =
    typeof data.score === "number" ? data.score :
    typeof data.toxicity === "number" ? data.toxicity :
    typeof data.probability === "number" ? data.probability : null;

  const label = data.label || data.category || data.classification || "";
  const flagged =
    typeof data.flagged === "boolean" ? data.flagged :
    typeof data.is_hate_speech === "boolean" ? data.is_hate_speech :
    score !== null ? score >= threshold :
    /hate|toxic|offensive|abusive/i.test(label);

  return {
    flagged,
    score,
    label,
    reason: data.explanation || data.reason || data.rationale || ""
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
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {})
        },
        body: JSON.stringify({ text: msg.text, platform: "instagram", source: "comment-draft" })
      });
      if (!res.ok) {
        sendResponse({ error: `HTTP ${res.status}` });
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
