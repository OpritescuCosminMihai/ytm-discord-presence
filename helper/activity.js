// Turns a song from the extension into a Discord activity.

// Discord needs 2 to 128 characters in each text field.
function text(value) {
  const s = String(value ?? "").trim();
  if (!s) return undefined;
  return s.length > 128 ? s.slice(0, 127) + "…" : s.padEnd(2, "\u200b");
}

// YouTube puts the size in the image address; ask for a sharper one.
function artwork(url) {
  if (typeof url !== "string" || !url.startsWith("https://")) return undefined;
  const big = url.replace(/=w\d+-h\d+/, "=w512-h512");
  return big.length <= 256 ? big : undefined;
}

export function buildActivity(track, { showButton = true, now = Date.now() } = {}) {
  const position = Number(track.position) || 0;
  const duration = Number(track.duration) || 0;
  const start = Math.round(now - position * 1000);
  const activity = {
    type: 2, // Listening
    status_display_type: 2, // show the song title in the member list
    details: text(track.title),
    state: text(track.artist),
    timestamps: { start, ...(duration > 0 && { end: Math.round(start + duration * 1000) }) },
    assets: { large_image: artwork(track.artwork), large_text: text(track.album) },
  };
  if (showButton && /^[\w-]{11}$/.test(track.videoId ?? "")) {
    activity.buttons = [{ label: "Play on YouTube Music", url: `https://music.youtube.com/watch?v=${track.videoId}` }];
  }
  return activity;
}

// True when Discord would show the same thing (the clock drifts a little between reports).
export function sameActivity(a, b) {
  if (!a || !b) return a === b;
  const strip = ({ timestamps, ...rest }) => JSON.stringify(rest);
  const near = (x = 0, y = 0) => Math.abs(x - y) < 2000;
  return strip(a) === strip(b) && near(a.timestamps.start, b.timestamps.start) && near(a.timestamps.end, b.timestamps.end);
}
