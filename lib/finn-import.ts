import * as cheerio from "cheerio";
import type { Car, CarImage } from "./types";

/**
 * Pure(ish) FINN parsing helpers. Everything here takes raw HTML (already
 * fetched/rendered by the importer script) and turns it into Car data.
 * Network + browser orchestration lives in scripts/import-finn-ads.ts.
 */

export interface ScrapedCar {
  finnId: string;
  url: string;
  title: string;
  variant?: string;
  price?: number | null;
  registrationFee?: number | null;
  year?: number | null;
  mileageKm?: number | null;
  gearbox?: string;
  fuel?: string;
  drivetrain?: string;
  bodyType?: string;
  powerHp?: number | null;
  engineVolume?: string;
  co2?: string;
  color?: string;
  seats?: number | null;
  doors?: number | null;
  towWeightKg?: number | null;
  weightKg?: number | null;
  bootSize?: string;
  euControlDeadline?: string;
  registrationNumber?: string;
  vin?: string;
  firstRegistered?: string;
  owners?: number | null;
  location?: string;
  description: string;
  equipment: string[];
  images: CarImage[];
}

/** Extract the numeric FINN id from any FINN url shape. */
export function extractFinnId(input: string): string | null {
  const m = input.match(/(\d{6,})/);
  return m ? m[1] : null;
}

/** Normalize any FINN url variant into the canonical mobility item url. */
export function normalizeFinnUrl(input: string): { finnId: string; url: string } {
  const trimmed = input.trim();
  const finnId = extractFinnId(trimmed);
  if (!finnId) {
    throw new Error(`Could not extract a FINN id from: ${input}`);
  }
  return {
    finnId,
    url: `https://www.finn.no/mobility/item/${finnId}`,
  };
}

// --- number / text helpers -------------------------------------------------

/** "192 751 km", "13 000 kr", "1 942,-" -> 192751 / 13000 / 1942 */
export function parseNorwegianNumber(value: string | undefined | null): number | null {
  if (!value) return null;
  const cleaned = value.replace(/ /g, " ");
  const digits = cleaned.replace(/[^\d]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) ? n : null;
}

function clean(text: string | undefined | null): string {
  return (text ?? "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
}

// --- image extraction ------------------------------------------------------

const FINN_IMG_RE = /https:\/\/images\.finncdn\.no\/dynamic\/[^\s"'\\,)<>]+/g;

/**
 * Extract every gallery image for THIS ad from the raw HTML.
 *
 * FINN renders image urls in React-style `srcSet` / `imageSrcSet` attributes
 * and <link rel=preload> tags that Cheerio's css selectors don't reach, so we
 * scan the raw markup instead. The page also embeds *recommended* ads' images,
 * so we only keep urls whose digits contain this ad's finnId — that isolates
 * the real gallery. Every variant is normalized to the 1600w size and
 * deduplicated, preserving document (gallery) order.
 */
export function extractImages(html: string, finnId: string, title: string): CarImage[] {
  const byKey = new Map<string, string>();

  for (const raw of html.match(FINN_IMG_RE) ?? []) {
    const url = raw.replace(/[).,]+$/, "");
    const m = url.match(/^(https:\/\/images\.finncdn\.no\/dynamic\/)([^/]+)\/(.+)$/);
    if (!m) continue;
    const rest = m[3].replace(/[?#].*$/, "");
    // Keep only this ad's photos. Both url shapes encode the finnId in their
    // digits: `item/<finnId>/<uuid>` and `…/323/475/567_<uuid>.jpg` (grouped).
    if (!rest.replace(/\D/g, "").includes(finnId)) continue;
    if (!byKey.has(rest)) byKey.set(rest, `${m[1]}1600w/${rest}`);
  }

  return Array.from(byKey.values()).map((url, i) => ({
    url,
    alt: `${title || "Bil"} bilde ${i + 1}`,
  }));
}

// --- metadata extraction ---------------------------------------------------

/**
 * FINN renders key facts as a definition-style list. We build a label->value
 * map by scanning dt/dd pairs and adjacent table cells, then read fields out
 * of it. This is resilient to markup churn because it keys off Norwegian
 * labels rather than fragile CSS paths.
 */
function buildFactMap($: cheerio.CheerioAPI): Map<string, string> {
  const facts = new Map<string, string>();

  $("dl").each((_, dl) => {
    const dts = $(dl).find("dt");
    dts.each((i, dt) => {
      const label = clean($(dt).text()).toLowerCase();
      const dd = $(dt).next("dd");
      const value = clean(dd.text());
      if (label && value) facts.set(label, value);
    });
  });

  // Generic two-column rows (table or flex pairs).
  $("tr").each((_, tr) => {
    const cells = $(tr).find("th, td");
    if (cells.length === 2) {
      const label = clean($(cells[0]).text()).toLowerCase();
      const value = clean($(cells[1]).text());
      if (label && value && !facts.has(label)) facts.set(label, value);
    }
  });

  return facts;
}

function fact(facts: Map<string, string>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    for (const [label, value] of facts) {
      if (label.includes(key)) return value;
    }
  }
  return undefined;
}

/** "23.08.2026" -> "2026-08-23". Returns the raw string if unparseable. */
function parseNorwegianDate(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const m = value.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (!m) return clean(value) || undefined;
  const [, d, mo, y] = m;
  return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

/**
 * Pull a Norwegian "1954 Setskog" style location out of the raw markup.
 * Requires the 4-digit number to also appear as a `postalCode=NNNN` link
 * param so we don't mistake a model year ("2006 Suzuki …") for a postcode.
 */
function extractLocation(html: string): string | undefined {
  for (const m of html.matchAll(/>(\d{4})\s+([A-ZÆØÅ][A-Za-zÆØÅæøå.\- ]{1,28})</g)) {
    if (html.includes(`postalCode=${m[1]}`)) return `${m[1]} ${m[2].trim()}`;
  }
  return undefined;
}

export function parseCarFromHtml(html: string, url: string, finnId: string): ScrapedCar {
  const $ = cheerio.load(html);
  const facts = buildFactMap($);

  const rawTitle =
    clean($("h1").first().text()) ||
    clean($('meta[property="og:title"]').attr("content")) ||
    "";
  // FINN h1 is often "Make Model — variant"; split on common separators.
  const [titlePart, ...variantParts] = rawTitle.split(/[–—|]/);
  const title = clean(titlePart) || rawTitle;
  const variant = clean(variantParts.join(" ")) || undefined;

  const equipment: string[] = [];
  $("section, div").each((_, el) => {
    const heading = clean($(el).find("h2, h3").first().text()).toLowerCase();
    if (heading.includes("utstyr")) {
      $(el)
        .find("li")
        .each((__, li) => {
          const t = clean($(li).text());
          if (t) equipment.push(t);
        });
    }
  });

  const description =
    clean($('[data-testid="expandable-description"]').text()) ||
    clean($("section:contains('Beskrivelse')").find("p, div").text()) ||
    clean($('meta[property="og:description"]').attr("content")) ||
    "";

  const priceText =
    fact(facts, "totalpris", "pris eks", "pris") ||
    clean($('[data-testid="price"]').text());

  return {
    finnId,
    url,
    title: title || `FINN ${finnId}`,
    variant,
    price: parseNorwegianNumber(priceText),
    registrationFee: parseNorwegianNumber(fact(facts, "omregistrering")),
    year: parseNorwegianNumber(fact(facts, "modellår", "årsmodell")),
    mileageKm: parseNorwegianNumber(fact(facts, "kilometer", "kilometerstand")),
    gearbox: fact(facts, "girkasse", "gir"),
    fuel: fact(facts, "drivstoff"),
    drivetrain: fact(facts, "hjuldrift", "drivlinje"),
    bodyType: fact(facts, "karosseri"),
    powerHp: parseNorwegianNumber(fact(facts, "effekt", "hk")),
    engineVolume: fact(facts, "sylindervolum", "motor"),
    co2: fact(facts, "co2", "co₂"),
    color: fact(facts, "farge"),
    seats: parseNorwegianNumber(fact(facts, "seter")),
    doors: parseNorwegianNumber(fact(facts, "dører")),
    towWeightKg: parseNorwegianNumber(fact(facts, "maks tilhenger", "tilhengervekt")),
    weightKg: parseNorwegianNumber(fact(facts, "vekt", "egenvekt")),
    bootSize: fact(facts, "bagasje"),
    euControlDeadline: parseNorwegianDate(fact(facts, "neste eu", "frist for eu", "eu-kontroll")),
    registrationNumber: fact(facts, "registreringsnummer", "regnr"),
    vin: fact(facts, "chassis", "vin"),
    firstRegistered: parseNorwegianDate(fact(facts, "1. gang registrert", "første gang registrert")),
    owners: parseNorwegianNumber(fact(facts, "antall eiere", "eiere")),
    location:
      fact(facts, "sted", "poststed") ||
      clean($('[data-testid="object-address"]').text()) ||
      extractLocation(html),
    description,
    equipment: Array.from(new Set(equipment)),
    images: extractImages(html, finnId, title),
  };
}

// --- validation + merge ----------------------------------------------------

export function validateScrapedCar(car: ScrapedCar): void {
  if (!car.finnId) throw new Error("Missing FINN ID");
  if (!car.title) throw new Error("Missing title");
  if (!car.url) throw new Error("Missing URL");
  if (!car.images || car.images.length === 0) {
    throw new Error(`No images found for ${car.url}`);
  }
}

/**
 * Build the Car record to persist, preserving verdict + notes (and the
 * original importedAt) from any existing entry. Re-import is non-destructive.
 */
export function mergeCar(scraped: ScrapedCar, existing?: Car): Car {
  const now = new Date().toISOString();
  return {
    ...scraped,
    variant: scraped.variant ?? existing?.variant,
    description: scraped.description || existing?.description || "",
    equipment: scraped.equipment.length ? scraped.equipment : existing?.equipment ?? [],
    importedAt: existing?.importedAt ?? now,
    updatedAt: now,
    verdict: existing?.verdict ?? "unseen",
    notes: existing?.notes ?? "",
  };
}
