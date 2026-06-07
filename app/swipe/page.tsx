import { getAllCars } from "@/lib/cars";
import SwipeDeck from "@/components/SwipeDeck";

// Always read the latest cars.json (verdicts change as you swipe).
export const dynamic = "force-dynamic";

export default async function SwipePage() {
  const cars = await getAllCars();

  if (cars.length === 0) {
    return (
      <main className="grid h-[100dvh] place-items-center px-8 text-center">
        <div className="space-y-3">
          <h1 className="text-xl font-semibold">Ingen biler enda</h1>
          <p className="max-w-xs text-sm text-neutral-400">
            Legg FINN-annonser i <code>data/finn-urls.txt</code> og kjør{" "}
            <code>pnpm import:finn</code>.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="h-[100dvh] overflow-hidden">
      <SwipeDeck cars={cars} />
    </main>
  );
}
