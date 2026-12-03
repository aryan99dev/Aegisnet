import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession, findUserById, verifyPassword, verifyTotp, updateUser } from "@/lib/auth";
import { createAlert, recordLog } from "@/lib/store";
import { sendAlertEmail } from "@/lib/email";

export async function POST(req: Request) {
  const store = await cookies();
  const token = store.get("aegis_session")?.value;
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const session = await verifySession(token);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = findUserById(session.uid);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  const body = await req.json();
  const password = String(body?.password ?? "");
  const code = String(body?.code ?? "");
  if (!(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }
  if (user.totpEnabled && user.totpSecret) {
    if (!verifyTotp(user.totpSecret, code)) {
      return NextResponse.json({ error: "Invalid code" }, { status: 401 });
    }
  }

  updateUser(user.id, { totpSecret: null, totpEnabled: false });
  recordLog("warn", "auth-service", `TOTP two-factor disabled for ${user.email}`);
  const alert = createAlert({
    title: "Two-factor authentication disabled",
    source: "IAM",
    severity: "high",
    asset: "auth-svc",
    summary: `${user.email} removed TOTP protection. The account is now password-only until a second factor is re-enrolled.`,
  });
  await sendAlertEmail(alert, user.email);

  return NextResponse.json({ ok: true });
}
