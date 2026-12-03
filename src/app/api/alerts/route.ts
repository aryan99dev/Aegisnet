import { NextResponse } from "next/server";
import { getAlerts, getMetrics } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ alerts: getAlerts(), metrics: getMetrics() });
}
