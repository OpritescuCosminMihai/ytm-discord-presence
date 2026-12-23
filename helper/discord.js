// Minimal client for the local socket that the Discord desktop app opens.
import net from "node:net";
import path from "node:path";
import { randomUUID } from "node:crypto";

const OP = { HANDSHAKE: 0, FRAME: 1, CLOSE: 2, PING: 3, PONG: 4 };
const RETRY_MS = 10000;
const MIN_GAP_MS = 4000; // Discord limits how often a presence can change

export function encode(op, data) {
  const body = Buffer.from(JSON.stringify(data));
  const head = Buffer.alloc(8);
  head.writeInt32LE(op, 0);
  head.writeInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
}

function socketPaths() {
  const ids = [...Array(10).keys()];
  if (process.platform === "win32") return ids.map((i) => `\\\\?\\pipe\\discord-ipc-${i}`);
  const { XDG_RUNTIME_DIR, TMPDIR, TMP, TEMP } = process.env;
  const base = XDG_RUNTIME_DIR || TMPDIR || TMP || TEMP || "/tmp";
  // The last two are where the Flatpak and Snap versions of Discord put it.
  return ["", "app/com.discordapp.Discord", "snap.discord"]
    .flatMap((dir) => ids.map((i) => path.join(base, dir, `discord-ipc-${i}`)));
}

function open(file) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection(file);
    socket.once("connect", () => { socket.off("error", reject); resolve(socket); });
    socket.once("error", reject);
  });
}

export class Discord {
  #clientId; #log; #socket = null; #ready = false; #activity = null; #lastSent = 0; #timer = null; #waiting = false;

  constructor(clientId, log = console.log) {
    this.#clientId = clientId;
    this.#log = log;
  }

  async connect() {
    for (const file of socketPaths()) {
      let socket;
      try { socket = await open(file); } catch { continue; }
      this.#attach(socket);
      return;
    }
    if (!this.#waiting) this.#log("Waiting for the Discord desktop app to open...");
    this.#waiting = true;
    setTimeout(() => this.connect(), RETRY_MS);
  }

  setActivity(activity) {
    this.#activity = activity;
    this.#flush();
  }

  #attach(socket) {
    this.#socket = socket;
    let buffer = Buffer.alloc(0);
    socket.on("error", () => {}); // "close" always follows
    socket.on("close", () => {
      if (this.#ready) this.#log("Lost the connection to Discord. Reconnecting...");
      this.#socket = null;
      this.#ready = false;
      setTimeout(() => this.connect(), RETRY_MS);
    });
    socket.on("data", (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= 8 && buffer.length >= 8 + buffer.readInt32LE(4)) {
        const op = buffer.readInt32LE(0);
        const end = 8 + buffer.readInt32LE(4);
        const data = JSON.parse(buffer.subarray(8, end).toString() || "null");
        buffer = buffer.subarray(end);
        this.#receive(op, data);
      }
    });
    socket.write(encode(OP.HANDSHAKE, { v: 1, client_id: this.#clientId }));
  }

  #receive(op, data) {
    if (op === OP.PING) this.#socket?.write(encode(OP.PONG, data));
    else if (op === OP.CLOSE) {
      this.#log(`Discord refused the connection: ${data?.message}. Check clientId in config.json.`);
      this.#socket?.end();
    } else if (data?.evt === "READY") {
      this.#ready = true;
      this.#waiting = false;
      this.#log(`Connected to Discord as ${data.data?.user?.username}.`);
      if (this.#activity) this.#flush();
    } else if (data?.evt === "ERROR") {
      this.#log(`Discord reported an error: ${data.data?.message}`);
    }
  }

  // Sends the newest activity, at most once per MIN_GAP_MS.
  #flush() {
    if (!this.#ready || this.#timer) return;
    const wait = this.#lastSent + MIN_GAP_MS - Date.now();
    if (wait > 0) {
      this.#timer = setTimeout(() => { this.#timer = null; this.#flush(); }, wait);
      return;
    }
    this.#lastSent = Date.now();
    this.#socket.write(encode(OP.FRAME, {
      cmd: "SET_ACTIVITY",
      args: { pid: process.pid, activity: this.#activity },
      nonce: randomUUID(),
    }));
  }
}
