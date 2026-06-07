import { NextResponse } from "next/server";
import { z } from "zod";
import { setVerdict } from "@/lib/cars";
import { VERDICTS } from "@/lib/types";

export const dynamic = "force-dynamic";

const Body = z.object({ verdict: z.enum(VERDICTS) });

export async function POST(
  req: Request,
  { params }: { params: { finnId: string } }
) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid verdict" }, { status: 400 });
  }

  const car = await setVerdict(params.finnId, parsed.data.verdict);
  if (!car) {
    return NextResponse.json({ error: "Car not found" }, { status: 404 });
  }
  return NextResponse.json({ finnId: car.finnId, verdict: car.verdict });
}
