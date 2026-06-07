import { promises as fs } from "node:fs";
import path from "node:path";
import { CarsFileSchema, type Car, type CarsFile, type Verdict } from "./types";

/**
 * Server-only persistence helpers for the JSON "database".
 * cars.json is the single source of truth — no DB, no auth.
 */

export const DATA_DIR = path.join(process.cwd(), "data");
export const CARS_FILE = path.join(DATA_DIR, "cars.json");

const EMPTY: CarsFile = { cars: [] };

export async function readCarsFile(): Promise<CarsFile> {
  try {
    const raw = await fs.readFile(CARS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return CarsFileSchema.parse(parsed);
  } catch (err: unknown) {
    if (isNodeError(err) && err.code === "ENOENT") {
      return { cars: [] };
    }
    throw err;
  }
}

export async function getAllCars(): Promise<Car[]> {
  const file = await readCarsFile();
  return file.cars;
}

export async function getCar(finnId: string): Promise<Car | undefined> {
  const cars = await getAllCars();
  return cars.find((c) => c.finnId === finnId);
}

export async function writeCarsFile(file: CarsFile): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const validated = CarsFileSchema.parse(file);
  // Write atomically via temp file to avoid corrupting cars.json on crash.
  const tmp = `${CARS_FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(validated, null, 2) + "\n", "utf8");
  await fs.rename(tmp, CARS_FILE);
}

/**
 * Update a single car in place via a mutator. Returns the updated car,
 * or undefined if no car with that finnId exists.
 */
export async function updateCar(
  finnId: string,
  mutate: (car: Car) => void
): Promise<Car | undefined> {
  const file = await readCarsFile();
  const car = file.cars.find((c) => c.finnId === finnId);
  if (!car) return undefined;
  mutate(car);
  car.updatedAt = new Date().toISOString();
  await writeCarsFile(file);
  return car;
}

export async function setVerdict(
  finnId: string,
  verdict: Verdict
): Promise<Car | undefined> {
  return updateCar(finnId, (car) => {
    car.verdict = verdict;
  });
}

export async function setNotes(
  finnId: string,
  notes: string
): Promise<Car | undefined> {
  return updateCar(finnId, (car) => {
    car.notes = notes;
  });
}

function isNodeError(err: unknown): err is NodeJS.ErrnoException {
  return err instanceof Error && "code" in err;
}

export const initialEmptyFile = EMPTY;
