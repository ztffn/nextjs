import type { Car } from "@/lib/types";
import { formatDate, formatKm } from "@/lib/format";

/** Compact chip row of the most important facts. */
export default function KeyInfoPills({ car }: { car: Car }) {
  const pills = [
    car.year != null && String(car.year),
    car.mileageKm != null && formatKm(car.mileageKm),
    car.gearbox,
    car.fuel,
    car.drivetrain,
    car.euControlDeadline && `EU OK til ${formatDate(car.euControlDeadline)}`,
  ].filter(Boolean) as string[];

  return (
    <div className="flex flex-wrap gap-2">
      {pills.map((p, i) => (
        <span
          key={i}
          className="rounded-full bg-neutral-800 px-3 py-1.5 text-sm text-neutral-200"
        >
          {p}
        </span>
      ))}
    </div>
  );
}
