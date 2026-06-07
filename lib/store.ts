"use client";

/**
 * Client store for verdicts and notes, backed by the shared server DB
 * (see lib/db.ts) through the /api endpoints.
 *
 * State is loaded once from GET /api/state and re-fetched when the window
 * regains focus, so changes made by your partner show up. Writes are
 * optimistic: the local cache updates immediately and the change is POSTed.
 */

import { useSyncExternalStore } from "react";
import type { Verdict } from "./types";

type Dict = Record<string, string>;

let verdicts: Dict = {};
let notes: Dict = {};
let started = false;

const listeners = new Set<() => void>();
const EMPTY: Dict = {};

function emit() {
  listeners.forEach((l) => l());
}

async function refetch() {
  try {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { verdicts?: Dict; notes?: Dict };
    verdicts = data.verdicts ?? {};
    notes = data.notes ?? {};
    emit();
  } catch {
    /* offline — keep current cache */
  }
}

function startOnce() {
  if (started || typeof window === "undefined") return;
  started = true;
  refetch();
  const onFocus = () => refetch();
  window.addEventListener("focus", onFocus);
  document.addEventListener("visibilitychange", onFocus);
}

function subscribe(cb: () => void) {
  startOnce();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

// --- mutations (optimistic) ------------------------------------------------

export function setVerdict(finnId: string, verdict: Verdict) {
  const next = { ...verdicts };
  if (verdict === "unseen") delete next[finnId];
  else next[finnId] = verdict;
  verdicts = next;
  emit();
  fetch(`/api/cars/${finnId}/verdict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ verdict }),
  }).catch(() => {});
}

export function setNotes(finnId: string, value: string) {
  const next = { ...notes };
  if (!value) delete next[finnId];
  else next[finnId] = value;
  notes = next;
  emit();
  fetch(`/api/cars/${finnId}/notes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ notes: value }),
  }).catch(() => {});
}

/** Non-reactive read for use inside event handlers. */
export function getVerdict(finnId: string, fallback: Verdict): Verdict {
  return (verdicts[finnId] as Verdict) ?? fallback;
}

// --- reactive hooks --------------------------------------------------------

export function useVerdictMap(): Dict {
  return useSyncExternalStore(subscribe, () => verdicts, () => EMPTY);
}

export function useVerdict(finnId: string, fallback: Verdict): Verdict {
  return useSyncExternalStore(
    subscribe,
    () => (verdicts[finnId] as Verdict) ?? fallback,
    () => fallback
  );
}

export function useNotes(finnId: string, fallback: string): string {
  return useSyncExternalStore(
    subscribe,
    () => notes[finnId] ?? fallback,
    () => fallback
  );
}
