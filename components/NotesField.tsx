"use client";

import { useEffect, useRef, useState } from "react";

type SaveState = "idle" | "saving" | "saved";

export default function NotesField({
  finnId,
  initial,
}: {
  finnId: string;
  initial: string;
}) {
  const [value, setValue] = useState(initial);
  const [state, setState] = useState<SaveState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const firstRender = useRef(true);

  useEffect(() => {
    // Don't save on initial mount.
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setState("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        await fetch(`/api/cars/${finnId}/notes`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes: value }),
        });
        setState("saved");
        setTimeout(() => setState("idle"), 1500);
      } catch {
        setState("idle");
      }
    }, 600);
    return () => clearTimeout(timer.current);
  }, [value, finnId]);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor="notes" className="text-sm font-medium text-neutral-300">
          Notater
        </label>
        <span className="text-xs text-neutral-500">
          {state === "saving" ? "Lagrer…" : state === "saved" ? "Lagret ✓" : ""}
        </span>
      </div>
      <textarea
        id="notes"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={4}
        placeholder="Skriv egne notater om bilen…"
        className="w-full resize-y rounded-2xl border border-neutral-800 bg-neutral-900 p-3 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-neutral-600 focus:outline-none"
      />
    </div>
  );
}
