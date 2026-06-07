import { NextResponse } from "next/server";
import { z } from "zod";
import { putVerdict } from "@/lib/db";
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
  try {
    await putVerdict(params.finnId, parsed.data.verdict);
    return NextResponse.json({ finnId: params.finnId, verdict: parsed.data.verdict });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
