// Loads config.json, which stays on your computer. The first run creates it from config.example.json.
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const file = (name) => fileURLToPath(new URL(name, import.meta.url));

export function loadConfig() {
  if (!existsSync(file("config.json"))) copyFileSync(file("config.example.json"), file("config.json"));
  return JSON.parse(readFileSync(file("config.json"), "utf8"));
}
