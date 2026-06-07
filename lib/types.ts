import { z } from "zod";

export const VERDICTS = ["unseen", "liked", "rejected", "maybe"] as const;
export type Verdict = (typeof VERDICTS)[number];

export const CarImageSchema = z.object({
  url: z.string().url(),
  alt: z.string().default(""),
});
export type CarImage = z.infer<typeof CarImageSchema>;

/**
 * The full car record stored in /data/cars.json.
 * Only finnId, url, title and images are strictly required by the importer
 * (see validation); everything else is best-effort metadata scraped from FINN.
 */
export const CarSchema = z.object({
  finnId: z.string().min(1),
  url: z.string().url(),
  title: z.string().min(1),
  variant: z.string().optional(),
  price: z.number().nullable().optional(),
  registrationFee: z.number().nullable().optional(),
  year: z.number().nullable().optional(),
  mileageKm: z.number().nullable().optional(),
  gearbox: z.string().optional(),
  fuel: z.string().optional(),
  drivetrain: z.string().optional(),
  bodyType: z.string().optional(),
  powerHp: z.number().nullable().optional(),
  engineVolume: z.string().optional(),
  co2: z.string().optional(),
  color: z.string().optional(),
  seats: z.number().nullable().optional(),
  doors: z.number().nullable().optional(),
  towWeightKg: z.number().nullable().optional(),
  weightKg: z.number().nullable().optional(),
  bootSize: z.string().optional(),
  euControlDeadline: z.string().optional(),
  registrationNumber: z.string().optional(),
  vin: z.string().optional(),
  firstRegistered: z.string().optional(),
  owners: z.number().nullable().optional(),
  location: z.string().optional(),
  description: z.string().default(""),
  equipment: z.array(z.string()).default([]),
  images: z.array(CarImageSchema).min(1),
  importedAt: z.string(),
  updatedAt: z.string(),
  verdict: z.enum(VERDICTS).default("unseen"),
  notes: z.string().default(""),
});
export type Car = z.infer<typeof CarSchema>;

export const CarsFileSchema = z.object({
  cars: z.array(CarSchema),
});
export type CarsFile = z.infer<typeof CarsFileSchema>;
