import { NextResponse } from "next/server";
import { updateAlertStatus } from "@/lib/store";
import type { Status } from "@/lib/data";

const actions: Record<string, Status> = {
  acknowledge: "investigating",
  resolve: "resolved",
  dismiss: "dismissed",
};

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const action = String(body?.action ?? "");
  const status = actions[action];
  if (!status) return NextResponse.json({ error: "Unknown action" }, { status: 400 });

  const alert = updateAlertStatus(id, status);
  if (!alert) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true, alert });
}
