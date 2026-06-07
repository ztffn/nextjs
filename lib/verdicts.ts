import type { Verdict } from "./types";
import { VERDICTS } from "./types";

export function isVerdict(value: unknown): value is Verdict {
  return typeof value === "string" && (VERDICTS as readonly string[]).includes(value);
}

export const VERDICT_LABELS: Record<Verdict, string> = {
  unseen: "Usett",
  liked: "Liker",
  rejected: "Avvist",
  maybe: "Kanskje",
};

export const VERDICT_EMOJI: Record<Verdict, string> = {
  unseen: "·",
  liked: "♥",
  rejected: "✕",
  maybe: "☆",
};

export const VERDICT_COLORS: Record<Verdict, string> = {
  unseen: "#94a3b8",
  liked: "#22c55e",
  rejected: "#ef4444",
  maybe: "#f59e0b",
};
