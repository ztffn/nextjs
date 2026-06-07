"use client";

import { useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import type { CarImage } from "@/lib/types";

/** Full-width, horizontally swipeable image gallery for the detail page. */
export default function ImageGallery({ images }: { images: CarImage[] }) {
  const [[index, dir], setState] = useState<[number, number]>([0, 0]);
  const count = images.length;

  const paginate = (step: number) => {
    setState(([i]) => {
      const next = (i + step + count) % count;
      return [next, step];
    });
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const power = info.offset.x + info.velocity.x * 0.15;
    if (power < -60) paginate(1);
    else if (power > 60) paginate(-1);
  };

  if (count === 0) {
    return <div className="aspect-[4/3] w-full bg-neutral-900" />;
  }

  return (
    <div className="relative aspect-[4/3] w-full select-none overflow-hidden bg-black">
      <AnimatePresence initial={false} custom={dir}>
        <motion.img
          key={index}
          src={images[index].url}
          alt={images[index].alt}
          draggable={false}
          className="absolute inset-0 h-full w-full object-contain"
          custom={dir}
          variants={{
            enter: (d: number) => ({ x: d > 0 ? "100%" : "-100%", opacity: 0.4 }),
            center: { x: 0, opacity: 1 },
            exit: (d: number) => ({ x: d > 0 ? "-100%" : "100%", opacity: 0.4 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ x: { type: "spring", stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.7}
          onDragEnd={onDragEnd}
        />
      </AnimatePresence>

      {count > 1 && (
        <>
          <button
            aria-label="Forrige bilde"
            onClick={() => paginate(-1)}
            className="absolute left-2 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-xl backdrop-blur sm:grid"
          >
            ‹
          </button>
          <button
            aria-label="Neste bilde"
            onClick={() => paginate(1)}
            className="absolute right-2 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-xl backdrop-blur sm:grid"
          >
            ›
          </button>

          <div className="absolute right-3 top-3 z-10 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium backdrop-blur">
            {index + 1} / {count}
          </div>

          <div className="absolute inset-x-0 bottom-2 z-10 flex justify-center gap-1.5">
            {images.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? "w-5 bg-white" : "w-1.5 bg-white/40"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
