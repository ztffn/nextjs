import type { Car } from "@/lib/types";
import { formatDate, formatKm, formatNumber } from "@/lib/format";

/** Full specification table — only rows with a value are shown. */
export default function SpecsTable({ car }: { car: Car }) {
  const rows: [string, string | number | null | undefined][] = [
    ["Modellår", car.year],
    ["Kilometerstand", car.mileageKm != null ? formatKm(car.mileageKm) : undefined],
    ["Girkasse", car.gearbox],
    ["Drivstoff", car.fuel],
    ["Hjuldrift", car.drivetrain],
    ["Karosseri", car.bodyType],
    ["Effekt", car.powerHp != null ? `${car.powerHp} hk` : undefined],
    ["Sylindervolum", car.engineVolume],
    ["CO₂-utslipp", car.co2],
    ["Farge", car.color],
    ["Seter", car.seats],
    ["Dører", car.doors],
    ["Maks tilhengervekt", car.towWeightKg != null ? `${formatNumber(car.towWeightKg)} kg` : undefined],
    ["Egenvekt", car.weightKg != null ? `${formatNumber(car.weightKg)} kg` : undefined],
    ["Bagasjerom", car.bootSize],
    ["Neste EU-kontroll", formatDate(car.euControlDeadline)],
    ["Registreringsnummer", car.registrationNumber],
    ["Chassisnr. (VIN)", car.vin],
    ["1. gang registrert", formatDate(car.firstRegistered)],
    ["Antall eiere", car.owners],
    ["Sted", car.location],
    ["Omregistrering", car.registrationFee != null ? `${formatNumber(car.registrationFee)} kr` : undefined],
  ];

  const visible = rows.filter(([, v]) => v != null && v !== "");

  return (
    <dl className="divide-y divide-neutral-800 overflow-hidden rounded-2xl border border-neutral-800">
      {visible.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 px-4 py-3 text-sm">
          <dt className="text-neutral-400">{label}</dt>
          <dd className="text-right font-medium text-neutral-100">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
