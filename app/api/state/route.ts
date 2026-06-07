import { NextResponse } from "next/server";
import { getState } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getState();
    return NextResponse.json(state, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    return NextResponse.json(
      { verdicts: {}, notes: {}, error: (err as Error).message },
      { status: 200 }
    );
  }
}
