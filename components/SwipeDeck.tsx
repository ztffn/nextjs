"use client";

/**
 * Tinder-style swipe deck, built on Framer Motion.
 *
 * The top card is a draggable motion.div whose x/y motion values drive its
 * rotation and the LIKE / NOPE / MAYBE overlay opacities. A decision is made on
 * drag end from offset + velocity (right = like, left = reject, up = maybe), or
 * via the action buttons / arrow keys, which animate the motion values off the
 * screen before committing. Supports undo and tap-to-open-detail.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { animate, motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import type { Car, Verdict } from "@/lib/types";
import { getVerdict, setVerdict } from "@/lib/store";
import CarSwipeCard from "./CarSwipeCard";

type Direction = "like" | "reject" | "maybe";

const SWIPE_X = 110; // px offset to trigger a horizontal decision
const SWIPE_UP = 110; // px offset to trigger an up (maybe) decision
const VELOCITY = 800; // px/s flick that also triggers a decision
const FLING = { duration: 0.32, ease: "easeOut" } as const;

const DIR_VERDICT: Record<Direction, Verdict> = {
  like: "liked",
  reject: "rejected",
  maybe: "maybe",
};

interface HistoryEntry {
  index: number;
  prevVerdict: Verdict;
}

export default function SwipeDeck({ cars }: { cars: Car[] }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-18, 18]);
  const likeOpacity = useTransform(x, [20, SWIPE_X], [0, 1]);
  const rejectOpacity = useTransform(x, [-SWIPE_X, -20], [1, 0]);
  const maybeOpacity = useTransform(y, [-SWIPE_UP, -20], [1, 0]);

  const animating = useRef(false);

  const top = cars[index];
  const done = index >= cars.length;

  // Reset the motion values whenever a new card reaches the top.
  useEffect(() => {
    x.set(0);
    y.set(0);
  }, [index, x, y]);

  const commit = useCallback(
    (dir: Direction) => {
      const car = cars[index];
      if (!car) return;
      setHistory((h) => [...h, { index, prevVerdict: getVerdict(car.finnId, car.verdict) }]);
      setVerdict(car.finnId, DIR_VERDICT[dir]);
      setIndex((i) => i + 1);
      animating.current = false;
    },
    [cars, index]
  );

  const fling = useCallback(
    (dir: Direction) => {
      if (animating.current || !cars[index]) return;
      animating.current = true;
      const w = typeof window !== "undefined" ? window.innerWidth : 800;
      const h = typeof window !== "undefined" ? window.innerHeight : 800;
      window.navigator?.vibrate?.(40);

      if (dir === "maybe") {
        animate(x, 0, FLING);
        animate(y, -h * 1.3, { ...FLING, onComplete: () => commit(dir) });
      } else {
        animate(y, 0, FLING);
        animate(x, dir === "like" ? w * 1.4 : -w * 1.4, {
          ...FLING,
          onComplete: () => commit(dir),
        });
      }
    },
    [cars, index, commit, x, y]
  );

  const undo = useCallback(() => {
    if (animating.current || history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setIndex(last.index);
    setVerdict(cars[last.index].finnId, last.prevVerdict);
  }, [history, cars]);

  const onDragEnd = useCallback(
    (_: unknown, info: PanInfo) => {
      const { offset, velocity } = info;
      const upDominant =
        (offset.y < -SWIPE_UP || velocity.y < -VELOCITY) &&
        Math.abs(offset.y) > Math.abs(offset.x);

      if (upDominant) fling("maybe");
      else if (offset.x > SWIPE_X || velocity.x > VELOCITY) fling("like");
      else if (offset.x < -SWIPE_X || velocity.x < -VELOCITY) fling("reject");
      else {
        // snap back
        animate(x, 0, { type: "spring", stiffness: 400, damping: 32 });
        animate(y, 0, { type: "spring", stiffness: 400, damping: 32 });
      }
    },
    [fling, x, y]
  );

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

  // up to 3 stacked cards (top + two behind for depth)
  const stack = cars.slice(index, index + 3);

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between px-5 pb-2 pt-3">
        <span className="text-sm font-medium text-neutral-400">FINN Bilswipe</span>
        <span className="text-sm text-neutral-500">
          {index + 1} / {cars.length}
        </span>
        <a href="/list" className="text-sm font-medium text-neutral-300 hover:text-white">
          Liste
        </a>
      </header>

      <div className="relative mx-auto w-full max-w-md flex-1 px-4">
        {stack
          .map((car, depth) => ({ car, depth }))
          .reverse()
          .map(({ car, depth }) => {
            const isTop = depth === 0;

            if (!isTop) {
              return (
                <div
                  key={car.finnId}
                  className="absolute inset-x-4 bottom-2 top-2"
                  style={{
                    zIndex: 10 - depth,
                    transform: `translateY(${depth * 12}px) scale(${1 - depth * 0.04})`,
                    filter: "brightness(0.7)",
                  }}
                >
                  <CarSwipeCard car={car} />
                </div>
              );
            }

            return (
              <motion.div
                key={car.finnId}
                className="absolute inset-x-4 bottom-2 top-2"
                style={{ x, y, rotate, zIndex: 10, touchAction: "none", cursor: "grab" }}
                drag
                dragSnapToOrigin={false}
                dragElastic={0.6}
                onDragEnd={onDragEnd}
                onTap={() => {
                  // framer suppresses onTap after a real drag, so a tap here
                  // means the card barely moved → open the detail page.
                  if (!animating.current) router.push(`/car/${car.finnId}`);
                }}
                whileTap={{ cursor: "grabbing" }}
              >
                <Badge motionOpacity={likeOpacity} color="#22c55e" rotate={-12} className="left-5 top-6">
                  LIK
                </Badge>
                <Badge motionOpacity={rejectOpacity} color="#ef4444" rotate={12} className="right-5 top-6">
                  NEI
                </Badge>
                <Badge
                  motionOpacity={maybeOpacity}
                  color="#f59e0b"
                  rotate={0}
                  className="left-1/2 top-10 -translate-x-1/2"
                >
                  KANSKJE
                </Badge>
                <CarSwipeCard car={car} />
              </motion.div>
            );
          })}
      </div>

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
  motionOpacity,
  className = "",
}: {
  children: React.ReactNode;
  color: string;
  rotate: number;
  motionOpacity: ReturnType<typeof useTransform<number, number>>;
  className?: string;
}) {
  return (
    <motion.div
      className={`pointer-events-none absolute z-20 rounded-lg border-4 px-3 py-1 text-2xl font-extrabold tracking-wider ${className}`}
      style={{ color, borderColor: color, opacity: motionOpacity, rotate }}
    >
      {children}
    </motion.div>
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
