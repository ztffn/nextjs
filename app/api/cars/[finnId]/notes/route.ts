import { NextResponse } from "next/server";
import { z } from "zod";
import { setNotes } from "@/lib/cars";

export const dynamic = "force-dynamic";

const Body = z.object({ notes: z.string().max(5000) });

export async function POST(
  req: Request,
  { params }: { params: { finnId: string } }
) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid notes" }, { status: 400 });
  }

  const car = await setNotes(params.finnId, parsed.data.notes);
  if (!car) {
    return NextResponse.json({ error: "Car not found" }, { status: 404 });
  }
  return NextResponse.json({ finnId: car.finnId, notes: car.notes });
}
