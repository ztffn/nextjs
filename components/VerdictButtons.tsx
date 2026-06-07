"use client";

import type { Verdict } from "@/lib/types";
import { VERDICT_LABELS, VERDICT_COLORS } from "@/lib/verdicts";
import { useVerdict, setVerdict } from "@/lib/store";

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
  const verdict = useVerdict(finnId, initial);

  const choose = (v: Verdict) => {
    // tapping the active one clears it back to "unseen"
    setVerdict(finnId, verdict === v ? "unseen" : v);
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
