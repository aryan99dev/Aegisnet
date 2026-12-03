import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession, findUserById, verifyTotp, updateUser } from "@/lib/auth";
import { recordLog } from "@/lib/store";

export async function POST(req: Request) {
  const store = await cookies();
  const token = store.get("aegis_session")?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const session = await verifySession(token);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = findUserById(session.uid);
  if (!user || !user.totpSecret) return NextResponse.json({ error: "Run setup first" }, { status: 400 });
  const body = await req.json();
  const code = String(body?.code ?? "");
  if (!verifyTotp(user.totpSecret, code)) {
    return NextResponse.json({ error: "Invalid code" }, { status: 401 });
  }
  updateUser(user.id, { totpEnabled: true });
  recordLog("info", "auth-service", `TOTP two-factor enabled for ${user.email}`);
  return NextResponse.json({ ok: true });
}
