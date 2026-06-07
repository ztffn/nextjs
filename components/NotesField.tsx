"use client";

import { useEffect, useRef, useState } from "react";
import { useNotes, setNotes } from "@/lib/store";

export default function NotesField({
  finnId,
  initial,
}: {
  finnId: string;
  initial: string;
}) {
  const stored = useNotes(finnId, initial);
  const [value, setValue] = useState(stored);
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  // Keep the field in sync if the stored value changes elsewhere.
  useEffect(() => {
    setValue(stored);
  }, [stored]);

  const onChange = (next: string) => {
    setValue(next);
    setSaved(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setNotes(finnId, next);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    }, 500);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor="notes" className="text-sm font-medium text-neutral-300">
          Notater
        </label>
        <span className="text-xs text-neutral-500">{saved ? "Lagret ✓" : ""}</span>
      </div>
      <textarea
        id="notes"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
        placeholder="Skriv egne notater om bilen…"
        className="w-full resize-y rounded-2xl border border-neutral-800 bg-neutral-900 p-3 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-neutral-600 focus:outline-none"
      />
    </div>
  );
}
