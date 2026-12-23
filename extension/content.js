// Runs on music.youtube.com and reports what is playing.
const POLL_MS = 2000;       // how often to look for a change
const HEARTBEAT_MS = 10000; // how often to report even without a change

let lastKey = null;
let lastSent = 0;

function readTrack() {
  const video = document.querySelector("video");
  if (!video || video.paused || video.ended) return null;
  if (document.querySelector("#movie_player.ad-showing")) return null;

  const meta = navigator.mediaSession?.metadata;
  const bar = document.querySelector("ytmusic-player-bar");
  const title = meta?.title || bar?.querySelector(".title")?.textContent.trim();
  if (!title) return null;
  // The player bar shows "Artist • Album • Year", so the artist comes first.
  const artist = meta?.artist || bar?.querySelector(".byline")?.textContent.split("•")[0].trim() || "";

  // The address bar can be on another page while music plays, so ask the player first.
  const link = document.querySelector("#movie_player a.ytp-title-link")?.href || location.href;
  let videoId = null;
  try { videoId = new URL(link).searchParams.get("v"); } catch {}

  return {
    title,
    artist,
    album: meta?.album || "",
    artwork: meta?.artwork?.at(-1)?.src || bar?.querySelector("img")?.src || "",
    videoId,
    position: video.currentTime,
    duration: Number.isFinite(video.duration) ? video.duration : 0,
  };
}

function report(force = false) {
  const track = readTrack();
  const key = track && [track.title, track.artist, track.album, track.videoId, Math.round(track.duration)].join("|");
  const due = track && Date.now() - lastSent > HEARTBEAT_MS;
  if (key === lastKey && !due && !(force && track)) return;
  lastKey = key;
  lastSent = Date.now();
  send(track ? { type: "playing", track } : { type: "stopped" });
}

function send(message) {
  try {
    chrome.runtime.sendMessage(message)?.catch(() => {});
  } catch {
    clearInterval(timer); // The extension was reloaded; this old copy should stop.
  }
}

// Media events don't bubble, but they can be caught on the way down.
for (const name of ["playing", "pause", "seeked", "ended"]) {
  document.addEventListener(name, () => report(true), true);
}
addEventListener("pagehide", () => { lastKey = null; send({ type: "stopped" }); });
const timer = setInterval(report, POLL_MS);
report();
