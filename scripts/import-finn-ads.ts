/**
 * FINN ad importer.
 *
 *   pnpm import:finn
 *
 * Reads FINN urls from data/finn-urls.txt, fetches each public ad page,
 * extracts metadata + every gallery image, validates required fields, and
 * merges into data/cars.json while preserving existing verdicts and notes.
 * Fails loudly when an ad ends up with zero images.
 *
 * Fetch strategy: a plain HTTP GET is used by default — FINN ad pages embed
 * the full gallery and spec sheet in the server-rendered HTML, so a headless
 * browser isn't required. Set IMPORT_RENDER=1 to render with Playwright
 * instead (useful if FINN ever moves the gallery behind hydration).
 *
 * data/finn-list.json (captured from the shared favourites list) is used as a
 * fallback so a car still imports with its core facts + cover image even if
 * its detail page can't be fetched.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  mergeCar,
  normalizeFinnUrl,
  parseCarFromHtml,
  validateScrapedCar,
  type ScrapedCar,
} from "../lib/finn-import";
import { CarsFileSchema, type Car } from "../lib/types";

const DATA_DIR = path.join(process.cwd(), "data");
const URLS_FILE = path.join(DATA_DIR, "finn-urls.txt");
const CARS_FILE = path.join(DATA_DIR, "cars.json");
const LIST_FILE = path.join(DATA_DIR, "finn-list.json");

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

interface SeedCar {
  finnId: string;
  title: string;
  year?: number;
  mileageKm?: number;
  totalPrice?: number;
  location?: string;
  image?: string;
  status?: string;
}

async function readUrls(): Promise<string[]> {
  const raw = await fs.readFile(URLS_FILE, "utf8").catch(() => "");
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
}

async function readSeed(): Promise<Map<string, SeedCar>> {
  try {
    const raw = await fs.readFile(LIST_FILE, "utf8");
    const parsed = JSON.parse(raw) as { cars: SeedCar[] };
    return new Map(parsed.cars.map((c) => [c.finnId, c]));
  } catch {
    return new Map();
  }
}

async function readExistingCars(): Promise<Map<string, Car>> {
  try {
    const raw = await fs.readFile(CARS_FILE, "utf8");
    const file = CarsFileSchema.parse(JSON.parse(raw));
    return new Map(file.cars.map((c) => [c.finnId, c]));
  } catch {
    return new Map();
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchHtml(url: string): Promise<string> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, "Accept-Language": "nb-NO,nb;q=0.9" },
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      lastErr = err;
      await sleep(1000 * (attempt + 1));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

/** Render with Playwright (only when IMPORT_RENDER=1). */
async function renderHtml(url: string): Promise<string> {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ userAgent: USER_AGENT });
    await page.goto(url, { waitUntil: "networkidle", timeout: 45_000 });
    await page.waitForTimeout(1200);
    return await page.content();
  } finally {
    await browser.close();
  }
}

/** Build a minimal ScrapedCar from the captured favourites-list data. */
function scrapedFromSeed(seed: SeedCar, url: string): ScrapedCar | null {
  if (!seed.image) return null;
  return {
    finnId: seed.finnId,
    url,
    title: seed.title,
    price: seed.totalPrice ?? null,
    year: seed.year ?? null,
    mileageKm: seed.mileageKm ?? null,
    location: seed.location,
    description: "",
    equipment: [],
    images: [{ url: seed.image.replace(/\/(default|\d+w)\//, "/1600w/"), alt: seed.title }],
  };
}

async function main() {
  const urls = await readUrls();
  if (!urls.length) {
    console.error(`No urls found in ${URLS_FILE}. Add one FINN url per line.`);
    process.exit(1);
  }

  const useRender = process.env.IMPORT_RENDER === "1";
  console.log(`Importing ${urls.length} FINN ad(s)${useRender ? " (Playwright render)" : ""}…`);

  const seed = await readSeed();
  const existing = await readExistingCars();
  const result = new Map<string, Car>(existing);
  const failures: string[] = [];

  for (const input of urls) {
    let finnId: string;
    let url: string;
    try {
      ({ finnId, url } = normalizeFinnUrl(input));
    } catch (err) {
      console.error(`✗ ${input}: ${(err as Error).message}`);
      failures.push(input);
      continue;
    }

    process.stdout.write(`→ ${finnId} … `);
    let scraped: ScrapedCar | null = null;
    try {
      const html = useRender ? await renderHtml(url) : await fetchHtml(url);
      scraped = parseCarFromHtml(html, url, finnId);
      // Backfill any gaps from the captured list data.
      const s = seed.get(finnId);
      if (s) {
        scraped.title ||= s.title;
        scraped.year ??= s.year ?? null;
        scraped.mileageKm ??= s.mileageKm ?? null;
        // Keep a confirmed "NNNN Place" from the page; otherwise use the
        // clean place name captured from the favourites list.
        if (!/^\d{4}\s/.test(scraped.location ?? "")) scraped.location = s.location;
        if (scraped.price == null) scraped.price = s.totalPrice ?? null;
      }
    } catch (err) {
      process.stdout.write(`fetch failed (${(err as Error).message}); `);
    }

    // Fall back to the captured list data if the page gave us nothing usable.
    if (!scraped || scraped.images.length === 0) {
      const s = seed.get(finnId);
      const fallback = s ? scrapedFromSeed(s, url) : null;
      if (fallback) {
        scraped = fallback;
        process.stdout.write("using list fallback; ");
      }
    }

    try {
      if (!scraped) throw new Error("no data");
      validateScrapedCar(scraped);
      result.set(finnId, mergeCar(scraped, existing.get(finnId)));
      console.log(`ok (${scraped.images.length} images)`);
    } catch (err) {
      console.log("FAILED");
      console.error(`  ${(err as Error).message}`);
      failures.push(url);
    }

    if (!useRender) await sleep(400); // be polite between requests
  }

  const file = CarsFileSchema.parse({ cars: Array.from(result.values()) });
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(CARS_FILE, JSON.stringify(file, null, 2) + "\n", "utf8");
  console.log(`\nWrote ${file.cars.length} car(s) to ${CARS_FILE}`);

  if (failures.length) {
    console.error(`\n${failures.length} ad(s) failed:`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
