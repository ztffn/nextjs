"use client";

/**
 * Tinder-style swipe deck.
 *
 * The drag physics (translate + rotate while dragging, ~100px fling threshold,
 * programmatic button swipes) are adapted from almond-bongbong/react-swipe-deck
 * (MIT). It's a Vite demo rather than a publishable package, so the mechanic is
 * re-implemented here as a Next.js client component and extended with an
 * up-swipe (Maybe), an undo, tap-to-open-detail, and verdict persistence.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Car, Verdict } from "@/lib/types";
import CarSwipeCard from "./CarSwipeCard";

type Direction = "like" | "reject" | "maybe";

const SWIPE_X = 110; // px to trigger a horizontal decision
const SWIPE_UP = 110; // px to trigger an up (maybe) decision
const TAP_SLOP = 8; // px of movement still considered a tap
const FLING_MS = 320;

const DIR_VERDICT: Record<Direction, Verdict> = {
  like: "liked",
  reject: "rejected",
  maybe: "maybe",
};

function persistVerdict(finnId: string, verdict: Verdict) {
  fetch(`/api/cars/${finnId}/verdict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ verdict }),
  }).catch(() => {
    /* optimistic — ignore network errors for this local app */
  });
}

interface HistoryEntry {
  index: number;
  prevVerdict: Verdict;
}

export default function SwipeDeck({ cars }: { cars: Car[] }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [drag, setDrag] = useState({ dx: 0, dy: 0 });

  const topRef = useRef<HTMLDivElement>(null);
  const start = useRef({ x: 0, y: 0 });
  const dragging = useRef(false);
  const moved = useRef(false);
  const animating = useRef(false);

  const top = cars[index];
  const done = index >= cars.length;

  const resetTopTransform = useCallback(() => {
    const el = topRef.current;
    if (el) {
      el.style.transition = "";
      el.style.transform = "";
    }
    setDrag({ dx: 0, dy: 0 });
  }, []);

  const commit = useCallback(
    (dir: Direction) => {
      const car = cars[index];
      if (!car) return;
      setHistory((h) => [...h, { index, prevVerdict: car.verdict }]);
      persistVerdict(car.finnId, DIR_VERDICT[dir]);
      setIndex((i) => i + 1);
      // The flung card unmounts on index change; clear ref styles for the next.
      requestAnimationFrame(resetTopTransform);
      animating.current = false;
    },
    [cars, index, resetTopTransform]
  );

  const fling = useCallback(
    (dir: Direction) => {
      if (animating.current || !cars[index]) return;
      animating.current = true;
      const el = topRef.current;
      if (el) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const to =
          dir === "like"
            ? `translate(${w * 1.4}px, 0) rotate(22deg)`
            : dir === "reject"
              ? `translate(${-w * 1.4}px, 0) rotate(-22deg)`
              : `translate(0, ${-h * 1.3}px)`;
        el.style.transition = `transform ${FLING_MS}ms ease-out`;
        el.style.transform = to;
      }
      window.navigator?.vibrate?.(40);
      window.setTimeout(() => commit(dir), FLING_MS);
    },
    [cars, index, commit]
  );

  const undo = useCallback(() => {
    if (animating.current || history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setIndex(last.index);
    persistVerdict(cars[last.index].finnId, last.prevVerdict);
    requestAnimationFrame(resetTopTransform);
  }, [history, cars, resetTopTransform]);

  // --- pointer drag on the top card ---------------------------------------

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (animating.current) return;
    dragging.current = true;
    moved.current = false;
    start.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.style.transition = "";
    document.body.classList.add("swipe-locked");
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    if (Math.abs(dx) > TAP_SLOP || Math.abs(dy) > TAP_SLOP) moved.current = true;
    const rot = Math.max(-15, Math.min(15, dx / 20));
    const el = topRef.current;
    if (el) el.style.transform = `translate(${dx}px, ${dy}px) rotate(${rot}deg)`;
    setDrag({ dx, dy });
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    document.body.classList.remove("swipe-locked");
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* pointer already released */
    }

    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;

    // A tap (no real movement) opens the detail page.
    if (!moved.current) {
      if (top) router.push(`/car/${top.finnId}`);
      return;
    }

    const upDominant = dy < -SWIPE_UP && Math.abs(dy) > Math.abs(dx);
    if (upDominant) fling("maybe");
    else if (dx > SWIPE_X) fling("like");
    else if (dx < -SWIPE_X) fling("reject");
    else {
      // snap back
      const el = topRef.current;
      if (el) {
        el.style.transition = "transform 0.25s ease-out";
        el.style.transform = "translate(0,0) rotate(0deg)";
      }
      setDrag({ dx: 0, dy: 0 });
    }
  };

  // keyboard shortcuts (handy on desktop)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") fling("reject");
      else if (e.key === "ArrowRight") fling("like");
      else if (e.key === "ArrowUp") fling("maybe");
      else if (e.key === "z" || e.key === "Z") undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fling, undo]);

  // --- overlay badge opacities --------------------------------------------
  const likeOp = drag.dx > 0 ? Math.min(1, drag.dx / SWIPE_X) : 0;
  const rejectOp = drag.dx < 0 ? Math.min(1, -drag.dx / SWIPE_X) : 0;
  const maybeOp = drag.dy < 0 ? Math.min(1, -drag.dy / SWIPE_UP) : 0;

  if (done) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-6 px-8 text-center">
        <div className="text-5xl">🏁</div>
        <h2 className="text-xl font-semibold">Ferdig med bunken!</h2>
        <p className="max-w-xs text-sm text-neutral-400">
          Du har vurdert alle {cars.length} bilene. Se hva du likte i listen.
        </p>
        <div className="flex gap-3">
          {history.length > 0 && (
            <button
              onClick={undo}
              className="rounded-full border border-neutral-700 px-5 py-2.5 text-sm font-medium hover:bg-neutral-800"
            >
              ↩ Angre siste
            </button>
          )}
          <a
            href="/list"
            className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-neutral-200"
          >
            Se listen
          </a>
        </div>
      </div>
    );
  }

  // render up to 3 stacked cards (top + two behind for depth)
  const stack = cars.slice(index, index + 3);

  return (
    <div className="flex h-full flex-col">
      {/* top bar */}
      <header className="flex items-center justify-between px-5 pb-2 pt-3">
        <span className="text-sm font-medium text-neutral-400">FINN Bilswipe</span>
        <span className="text-sm text-neutral-500">
          {index + 1} / {cars.length}
        </span>
        <a href="/list" className="text-sm font-medium text-neutral-300 hover:text-white">
          Liste
        </a>
      </header>

      {/* card area */}
      <div className="relative mx-auto w-full max-w-md flex-1 px-4">
        {stack
          .map((car, i) => ({ car, depth: i }))
          .reverse()
          .map(({ car, depth }) => {
            const isTop = depth === 0;
            return (
              <div
                key={car.finnId}
                ref={isTop ? topRef : undefined}
                onPointerDown={isTop ? onPointerDown : undefined}
                onPointerMove={isTop ? onPointerMove : undefined}
                onPointerUp={isTop ? endDrag : undefined}
                onPointerCancel={isTop ? endDrag : undefined}
                className="absolute inset-x-4 bottom-2 top-2"
                style={{
                  zIndex: 10 - depth,
                  cursor: isTop ? "grab" : "default",
                  touchAction: "none",
                  ...(isTop
                    ? {}
                    : {
                        transform: `translateY(${depth * 12}px) scale(${1 - depth * 0.04})`,
                        filter: "brightness(0.7)",
                      }),
                }}
              >
                {isTop && (
                  <>
                    <Badge color="#22c55e" rotate={-12} className="left-5 top-6" opacity={likeOp}>
                      LIK
                    </Badge>
                    <Badge color="#ef4444" rotate={12} className="right-5 top-6" opacity={rejectOp}>
                      NEI
                    </Badge>
                    <Badge
                      color="#f59e0b"
                      rotate={0}
                      className="left-1/2 top-10 -translate-x-1/2"
                      opacity={maybeOp}
                    >
                      KANSKJE
                    </Badge>
                  </>
                )}
                <CarSwipeCard car={car} />
              </div>
            );
          })}
      </div>

      {/* action buttons */}
      <div className="flex items-center justify-center gap-6 px-6 pb-7 pt-3">
        <ActionButton label="Avvis" onClick={() => fling("reject")} color="#ef4444">
          ✕
        </ActionButton>
        <ActionButton label="Angre" onClick={undo} color="#a3a3a3" small disabled={!history.length}>
          ↩
        </ActionButton>
        <ActionButton label="Kanskje" onClick={() => fling("maybe")} color="#f59e0b" small>
          ☆
        </ActionButton>
        <ActionButton label="Lik" onClick={() => fling("like")} color="#22c55e">
          ♥
        </ActionButton>
      </div>
    </div>
  );
}

function Badge({
  children,
  color,
  rotate,
  opacity,
  className = "",
}: {
  children: React.ReactNode;
  color: string;
  rotate: number;
  opacity: number;
  className?: string;
}) {
  return (
    <div
      className={`pointer-events-none absolute z-20 rounded-lg border-4 px-3 py-1 text-2xl font-extrabold tracking-wider ${className}`}
      style={{ color, borderColor: color, opacity, transform: `rotate(${rotate}deg)` }}
    >
      {children}
    </div>
  );
}

function ActionButton({
  children,
  label,
  onClick,
  color,
  small,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  color: string;
  small?: boolean;
  disabled?: boolean;
}) {
  const size = small ? "h-12 w-12 text-xl" : "h-16 w-16 text-3xl";
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid ${size} place-items-center rounded-full border-2 bg-neutral-900 shadow-lg transition active:scale-90 disabled:opacity-30`}
      style={{ borderColor: color, color }}
    >
      {children}
    </button>
  );
}
