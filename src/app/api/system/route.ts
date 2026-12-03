import { NextResponse } from "next/server";
import os from "node:os";
import { getMetrics } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const metrics = getMetrics();
  return NextResponse.json({
    emailAlerts: Boolean(process.env.RESEND_API_KEY && process.env.ALERT_EMAIL),
    emailConfigured: Boolean(process.env.RESEND_API_KEY),
    alertRecipient: process.env.ALERT_EMAIL ? "configured" : "not set",
    store: ".data/console.json",
    runtime: `Node ${process.versions.node}`,
    platform: `${os.platform()} ${os.arch()}`,
    events: metrics.totalEvents,
    users: metrics.users,
  });
}
