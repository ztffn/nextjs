import Link from "next/link";
import type { Car } from "@/lib/types";
import { formatPrice, formatNumber } from "@/lib/format";
import { VERDICT_LABELS } from "@/lib/verdicts";
import ImageGallery from "./ImageGallery";
import KeyInfoPills from "./KeyInfoPills";
import SpecsTable from "./SpecsTable";
import VerdictButtons from "./VerdictButtons";
import NotesField from "./NotesField";

export default function CarDetailPage({ car }: { car: Car }) {
  return (
    <main className="mx-auto min-h-full w-full max-w-md bg-neutral-950 pb-16">
      {/* top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-neutral-950/85 px-4 py-3 backdrop-blur">
        <Link href="/swipe" className="text-sm font-medium text-neutral-300 hover:text-white">
          ‹ Sveip
        </Link>
        <span className="text-xs text-neutral-500">
          {VERDICT_LABELS[car.verdict]}
        </span>
        <Link href="/list" className="text-sm font-medium text-neutral-300 hover:text-white">
          Liste
        </Link>
      </div>

      {/* 1. Gallery */}
      <ImageGallery images={car.images} />

      <div className="space-y-7 px-4 pt-5">
        {/* 2. Header */}
        <header>
          <h1 className="text-2xl font-bold leading-tight">{car.title}</h1>
          {car.variant && <p className="mt-0.5 text-neutral-400">{car.variant}</p>}
          <p className="mt-3 text-3xl font-extrabold tracking-tight">
            {formatPrice(car.price)}
          </p>
          {car.registrationFee != null && (
            <p className="mt-1 text-sm text-neutral-500">
              + {formatNumber(car.registrationFee)} kr omregistrering
            </p>
          )}
        </header>

        {/* Verdict */}
        <section>
          <VerdictButtons finnId={car.finnId} initial={car.verdict} />
        </section>

        {/* 3. Key facts */}
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Nøkkelinfo
          </h2>
          <KeyInfoPills car={car} />
        </section>

        {/* 4. Specs */}
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Spesifikasjoner
          </h2>
          <SpecsTable car={car} />
        </section>

        {/* 5. Equipment */}
        {car.equipment.length > 0 && (
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Utstyr
            </h2>
            <div className="flex flex-wrap gap-2">
              {car.equipment.map((item, i) => (
                <span
                  key={i}
                  className="rounded-full bg-neutral-800 px-3 py-1.5 text-sm text-neutral-200"
                >
                  {item}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* 6. Description */}
        {car.description && (
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Beskrivelse
            </h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-neutral-300">
              {car.description}
            </p>
          </section>
        )}

        {/* 7. Notes */}
        <section>
          <NotesField finnId={car.finnId} initial={car.notes} />
        </section>

        {/* 8. Original FINN link */}
        <section>
          <a
            href={car.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-2xl border border-neutral-700 py-3 text-center text-sm font-semibold hover:bg-neutral-900"
          >
            Åpne original annonse på FINN ↗
          </a>
        </section>
      </div>
    </main>
  );
}
