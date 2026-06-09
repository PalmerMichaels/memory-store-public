import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { SeedData } from "./types.js";

export function loadSeed(path = resolve(process.cwd(), "data/seed.json")): SeedData {
  const raw = readFileSync(path, "utf8");
  return JSON.parse(raw) as SeedData;
}
