const DEFAULTS = { endpoint: "", apiKey: "", threshold: 0.5 };
const ids = ["endpoint", "apiKey", "threshold"];

chrome.storage.sync.get(DEFAULTS, (s) => {
  ids.forEach((id) => (document.getElementById(id).value = s[id]));
});

document.getElementById("save").addEventListener("click", () => {
  const values = Object.fromEntries(ids.map((id) => [id, document.getElementById(id).value.trim()]));
  values.threshold = Number(values.threshold) || 0.5;
  chrome.storage.sync.set(values, () => {
    const status = document.getElementById("status");
    status.textContent = "Saved";
    setTimeout(() => (status.textContent = ""), 1500);
  });
});
