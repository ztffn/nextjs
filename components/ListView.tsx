"use client";

import Link from "next/link";
import type { Car, Verdict } from "@/lib/types";
import { formatKm, formatPrice } from "@/lib/format";
import { VERDICT_LABELS, VERDICT_COLORS } from "@/lib/verdicts";
import { useVerdictMap } from "@/lib/store";

const ORDER: Verdict[] = ["liked", "maybe", "rejected", "unseen"];

export default function ListView({ cars }: { cars: Car[] }) {
  const verdicts = useVerdictMap();
  const verdictOf = (c: Car): Verdict => (verdicts[c.finnId] as Verdict) ?? c.verdict;

  const groups = ORDER.map((verdict) => ({
    verdict,
    cars: cars.filter((c) => verdictOf(c) === verdict),
  })).filter((g) => g.cars.length > 0);

  return (
    <main className="mx-auto min-h-full w-full max-w-md px-4 pb-16">
      <div className="sticky top-0 z-10 flex items-center justify-between bg-neutral-950/85 py-3 backdrop-blur">
        <h1 className="text-lg font-semibold">Min liste</h1>
        <Link
          href="/swipe"
          className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-black"
        >
          Sveip
        </Link>
      </div>

      <div className="space-y-7 pt-3">
        {groups.map(({ verdict, cars }) => (
          <section key={verdict}>
            <h2
              className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide"
              style={{ color: VERDICT_COLORS[verdict] }}
            >
              {VERDICT_LABELS[verdict]}
              <span className="text-neutral-600">({cars.length})</span>
            </h2>
            <div className="space-y-2">
              {cars.map((car) => (
                <CarRow key={car.finnId} car={car} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}

function CarRow({ car }: { car: Car }) {
  return (
    <Link
      href={`/car/${car.finnId}`}
      className="flex items-center gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-2 transition hover:border-neutral-600"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={car.images[0]?.url}
        alt={car.title}
        className="h-16 w-20 flex-none rounded-lg object-cover"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{car.title}</p>
        <p className="truncate text-xs text-neutral-400">
          {car.year} · {formatKm(car.mileageKm)}
        </p>
        <p className="text-sm font-semibold">{formatPrice(car.price)}</p>
      </div>
    </Link>
  );
}
