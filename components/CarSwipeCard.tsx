import type { Car } from "@/lib/types";
import { formatKm, formatPrice, shortDrivetrain } from "@/lib/format";

/**
 * Presentational full-bleed car card used inside the swipe deck.
 * All gesture handling lives in SwipeDeck; this is purely visual.
 */
export default function CarSwipeCard({ car }: { car: Car }) {
  const cover = car.images[0]?.url;
  const facts = [car.gearbox, car.fuel, shortDrivetrain(car.drivetrain)].filter(Boolean);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[28px] bg-neutral-900 shadow-2xl">
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cover}
          alt={car.images[0]?.alt ?? car.title}
          draggable={false}
          className="absolute inset-0 h-full w-full select-none object-cover"
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center text-neutral-600">
          Ingen bilde
        </div>
      )}

      {/* image count chip */}
      {car.images.length > 1 && (
        <div className="absolute right-4 top-4 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium backdrop-blur">
          {car.images.length} bilder
        </div>
      )}

      {/* bottom gradient + info */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-5 pb-6 pt-24">
        <h2 className="text-2xl font-semibold leading-tight">{car.title}</h2>
        {car.variant && (
          <p className="mt-0.5 text-sm text-neutral-300">{car.variant}</p>
        )}

        <p className="mt-3 text-2xl font-bold tracking-tight">{formatPrice(car.price)}</p>

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-neutral-200">
          <span>{car.year ?? "–"}</span>
          <span aria-hidden>·</span>
          <span>{formatKm(car.mileageKm)}</span>
        </div>

        {facts.length > 0 && (
          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-neutral-300">
            {facts.map((f, i) => (
              <span key={i} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden>·</span>}
                {f}
              </span>
            ))}
          </div>
        )}

        {car.location && (
          <p className="mt-2 text-sm text-neutral-400">{car.location}</p>
        )}

        <p className="mt-3 text-xs text-neutral-500">Trykk for detaljer</p>
      </div>
    </div>
  );
}
