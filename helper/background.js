// Runs the helper with no window. Usage: node background.js [start|stop|enable|disable]
// "enable" and "disable" also turn starting with Windows on and off.
import { spawn, spawnSync } from "node:child_process";
import { openSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import http from "node:http";
import { loadConfig } from "./config.js";

const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const config = loadConfig();
const port = Number(process.env.PORT || config.port);
const RUN_KEY = "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run";
const NAME = "YTMDiscordPresence";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Resolves to the helper's status code, or 0 if nothing answered.
function call(path) {
  return new Promise((resolve) => {
    const req = http.request({ host: "127.0.0.1", port, path, method: "POST", headers: { Origin: "chrome-extension://" + "a".repeat(32) } },
      (res) => { res.resume(); resolve(res.statusCode); });
    req.on("error", () => resolve(0));
    req.end();
  });
}

async function start() {
  const status = await call("/ping");
  if (status === 204) return console.log("The helper is already running.");
  if (status) return oldHelper();
  const log = openSync(file("helper.log"), "w");
  spawn(process.execPath, [file("index.js")], { detached: true, windowsHide: true, stdio: ["ignore", log, log] }).unref();
  for (let i = 0; i < 20; i++) {
    await wait(250);
    if ((await call("/ping")) === 204) return console.log("The helper is running in the background.");
  }
  console.error("The helper didn't start:\n" + readFileSync(file("helper.log"), "utf8"));
  process.exitCode = 1;
}

async function stop() {
  const status = await call("/quit");
  if (status && status !== 204) return oldHelper();
  console.log(status ? "The helper has stopped." : "The helper wasn't running.");
}

function oldHelper() {
  console.error("An older helper window is still open. Close it, then run this again.");
  process.exitCode = 1;
}

function registry(args) {
  if (process.platform !== "win32") { console.error("Starting at sign-in is only set up for Windows."); process.exit(1); }
  return spawnSync("reg", args, { windowsHide: true, encoding: "utf8" });
}

const action = process.argv[2] ?? "start";
if (action === "start") await start();
else if (action === "stop") await stop();
else if (action === "enable") {
  const result = registry(["add", RUN_KEY, "/v", NAME, "/t", "REG_SZ", "/d", `"${process.execPath}" "${file("background.js")}" start`, "/f"]);
  if (result.status !== 0) { console.error("Couldn't turn on autostart: " + (result.stderr || result.error)); process.exit(1); }
  console.log("Autostart is on. The helper will start when you sign in to Windows.");
  await start();
} else if (action === "disable") {
  registry(["delete", RUN_KEY, "/v", NAME, "/f"]);
  console.log("Autostart is off.");
  await stop();
} else { console.error("Unknown action: " + action); process.exitCode = 1; }
