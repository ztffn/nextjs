/**
 * Server-side shared persistence for verdicts and notes.
 *
 * In production this talks to a Redis instance over its REST API (Upstash, or
 * Vercel KV which is Upstash under the hood) so state is shared across all
 * users/devices — no auth, just one shared list for you and your partner.
 *
 * When no Redis env vars are present (local dev) it falls back to a JSON file
 * at data/state.json so the app works out of the box.
 *
 * Configure with either pair of env vars:
 *   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN   (Upstash / Netlify)
 *   KV_REST_API_URL        + KV_REST_API_TOKEN          (Vercel KV integration)
 *
 * This module is server-only (imported solely by route handlers).
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Verdict } from "./types";

type Dict = Record<string, string>;
export interface State {
  verdicts: Dict;
  notes: Dict;
}

const REST_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const REST_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const useRedis = Boolean(REST_URL && REST_TOKEN);

const VKEY = "finn:verdicts";
const NKEY = "finn:notes";

// --- Redis (Upstash REST) adapter ------------------------------------------

async function redis(command: (string | number)[]): Promise<unknown> {
  const res = await fetch(REST_URL!, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REST_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis REST error ${res.status}`);
  const data = (await res.json()) as { result?: unknown; error?: string };
  if (data.error) throw new Error(data.error);
  return data.result;
}

/** Upstash HGETALL returns a flat [field, value, field, value, …] array. */
function pairsToDict(value: unknown): Dict {
  const dict: Dict = {};
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length - 1; i += 2) {
      dict[String(value[i])] = String(value[i + 1]);
    }
  } else if (value && typeof value === "object") {
    // Some REST responses return an object map directly.
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      dict[k] = String(v);
    }
  }
  return dict;
}

// --- local JSON-file adapter -----------------------------------------------

const FILE = path.join(process.cwd(), "data", "state.json");

async function readFileState(): Promise<State> {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<State>;
    return { verdicts: parsed.verdicts ?? {}, notes: parsed.notes ?? {} };
  } catch {
    return { verdicts: {}, notes: {} };
  }
}

async function writeFileState(state: State): Promise<void> {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(state, null, 2) + "\n", "utf8");
}

// --- public API ------------------------------------------------------------

export async function getState(): Promise<State> {
  if (!useRedis) return readFileState();
  const [v, n] = await Promise.all([redis(["HGETALL", VKEY]), redis(["HGETALL", NKEY])]);
  return { verdicts: pairsToDict(v), notes: pairsToDict(n) };
}

export async function putVerdict(finnId: string, verdict: Verdict): Promise<void> {
  if (!useRedis) {
    const state = await readFileState();
    if (verdict === "unseen") delete state.verdicts[finnId];
    else state.verdicts[finnId] = verdict;
    return writeFileState(state);
  }
  if (verdict === "unseen") await redis(["HDEL", VKEY, finnId]);
  else await redis(["HSET", VKEY, finnId, verdict]);
}

export async function putNotes(finnId: string, notes: string): Promise<void> {
  if (!useRedis) {
    const state = await readFileState();
    if (!notes) delete state.notes[finnId];
    else state.notes[finnId] = notes;
    return writeFileState(state);
  }
  if (!notes) await redis(["HDEL", NKEY, finnId]);
  else await redis(["HSET", NKEY, finnId, notes]);
}

export const persistenceMode = useRedis ? "redis" : "file";
