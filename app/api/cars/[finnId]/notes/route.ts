import { NextResponse } from "next/server";
import { z } from "zod";
import { putNotes } from "@/lib/db";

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
  try {
    await putNotes(params.finnId, parsed.data.notes);
    return NextResponse.json({ finnId: params.finnId, notes: parsed.data.notes });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
