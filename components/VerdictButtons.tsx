"use client";

import { useState, useTransition } from "react";
import type { Verdict } from "@/lib/types";
import { VERDICT_LABELS, VERDICT_COLORS } from "@/lib/verdicts";

const OPTIONS: { verdict: Verdict; icon: string }[] = [
  { verdict: "rejected", icon: "✕" },
  { verdict: "maybe", icon: "☆" },
  { verdict: "liked", icon: "♥" },
];

export default function VerdictButtons({
  finnId,
  initial,
}: {
  finnId: string;
  initial: Verdict;
}) {
  const [verdict, setVerdict] = useState<Verdict>(initial);
  const [, startTransition] = useTransition();

  const choose = (v: Verdict) => {
    const next = verdict === v ? "unseen" : v; // tapping the active one clears it
    setVerdict(next);
    startTransition(async () => {
      await fetch(`/api/cars/${finnId}/verdict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verdict: next }),
      }).catch(() => {});
    });
  };

  return (
    <div className="grid grid-cols-3 gap-3">
      {OPTIONS.map(({ verdict: v, icon }) => {
        const active = verdict === v;
        const color = VERDICT_COLORS[v];
        return (
          <button
            key={v}
            type="button"
            onClick={() => choose(v)}
            className="flex flex-col items-center gap-1 rounded-2xl border-2 py-3 text-sm font-semibold transition active:scale-95"
            style={{
              borderColor: color,
              background: active ? color : "transparent",
              color: active ? "#0a0a0a" : color,
            }}
          >
            <span className="text-xl">{icon}</span>
            {VERDICT_LABELS[v]}
          </button>
        );
      })}
    </div>
  );
}
