import http from "node:http";
import { loadConfig } from "./config.js";
import { Discord } from "./discord.js";
import { buildActivity, sameActivity } from "./activity.js";

const STALE_MS = 90000; // clear the presence if the tab goes quiet for this long

const config = loadConfig();
const clientId = String(process.env.DISCORD_CLIENT_ID || config.clientId || "");
const port = Number(process.env.PORT || config.port);
if (!/^\d{17,20}$/.test(clientId)) {
  console.error('Add your Discord application ID to helper/config.json, in quotes: "clientId": "123..."');
  process.exit(1);
}

const discord = new Discord(clientId);
let current = null;
let activeTab = null;
let staleTimer = null;

function show(activity) {
  if (sameActivity(current, activity)) return;
  if (activity?.details !== current?.details) console.log(activity ? `Playing: ${activity.details} - ${activity.state ?? ""}` : "Stopped");
  current = activity;
  discord.setActivity(activity);
}

function handle({ type, track, tab }) {
  if (type === "playing" && track?.title) {
    activeTab = tab;
    clearTimeout(staleTimer);
    staleTimer = setTimeout(() => show(null), STALE_MS);
    show(buildActivity(track, config));
  } else if (type === "stopped" && tab === activeTab) {
    clearTimeout(staleTimer);
    show(null);
  }
}

const server = http.createServer((req, res) => {
  const reply = (code) => res.writeHead(code).end();
  // Only a browser extension may talk to this, never a web page.
  if (!/^chrome-extension:\/\/[a-p]{32}$/.test(req.headers.origin ?? "")) return reply(403);
  if (req.method === "POST" && req.url === "/ping") return reply(204);
  if (req.method === "POST" && req.url === "/quit") {
    reply(204);
    console.log("Asked to stop.");
    setTimeout(() => process.exit(0), 100);
    return;
  }
  if (req.method !== "POST" || req.url !== "/update") return reply(404);
  let body = "";
  req.setEncoding("utf8");
  req.on("data", (chunk) => {
    body += chunk;
    if (body.length > 20000) req.destroy();
  });
  req.on("end", () => {
    try { handle(JSON.parse(body)); reply(204); } catch { reply(400); }
  });
});

server.on("error", (error) => {
  console.error(error.code === "EADDRINUSE" ? `Port ${port} is in use. Is the helper already running?` : error.message);
  process.exit(1);
});
server.listen(port, "127.0.0.1", () => {
  console.log(process.stdout.isTTY ? "Helper running. Keep this window open." : "Helper running in the background.");
  discord.connect();
});
