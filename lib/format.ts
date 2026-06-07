/** Norwegian-style formatting helpers shared across the UI. */

const nf = new Intl.NumberFormat("nb-NO");

export function formatNumber(n: number | null | undefined): string {
  return n == null ? "–" : nf.format(n);
}

export function formatPrice(n: number | null | undefined): string {
  return n == null ? "Pris på forespørsel" : `${nf.format(n)} kr`;
}

export function formatKm(n: number | null | undefined): string {
  return n == null ? "–" : `${nf.format(n)} km`;
}

/** "2026-08-23" -> "23.08.2026" */
export function formatDate(iso: string | undefined): string | undefined {
  if (!iso) return undefined;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

/** Short drivetrain label for the compact card view. */
export function shortDrivetrain(drivetrain: string | undefined): string | undefined {
  if (!drivetrain) return undefined;
  if (/firehjul|4wd|awd|4x4|4-?motion|quattro/i.test(drivetrain)) return "4WD";
  if (/forhjul/i.test(drivetrain)) return "Forhjul";
  if (/bakhjul/i.test(drivetrain)) return "Bakhjul";
  return drivetrain;
}
