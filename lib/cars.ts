import { CarsFileSchema, type Car } from "./types";
import carsJson from "@/data/cars.json";

/**
 * Read-only access to the bundled car catalogue.
 *
 * cars.json is imported (not read from disk at runtime) so the app works on
 * read-only serverless hosts and can be statically rendered. The importer
 * script (scripts/import-finn-ads.ts) is what writes cars.json, at dev/build
 * time. Per-user verdicts and notes live in localStorage — see lib/store.ts.
 */
const parsed = CarsFileSchema.parse(carsJson);

export const ALL_CARS: Car[] = parsed.cars;

export function getAllCars(): Car[] {
  return ALL_CARS;
}

export function getCar(finnId: string): Car | undefined {
  return ALL_CARS.find((c) => c.finnId === finnId);
}
