import { NextResponse } from "next/server";
import { getNodes } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ nodes: getNodes() });
}
