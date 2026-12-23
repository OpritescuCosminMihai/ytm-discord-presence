// Passes song updates from the YouTube Music tab to the helper app.
// If you change the port in helper/config.json, change it here too.
const HELPER_URL = "http://127.0.0.1:47823/update";

chrome.runtime.onMessage.addListener((message, sender) => {
  fetch(HELPER_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...message, tab: sender.tab?.id ?? 0 }),
  }).catch(() => {}); // The helper isn't running. The next update tries again.
});
