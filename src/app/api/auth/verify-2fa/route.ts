import { NextResponse } from "next/server";
import { verifyChallenge, findUserById, verifyTotp, issueSession, sanitizeUser } from "@/lib/auth";
import { sendLoginAlertEmail } from "@/lib/email";
import { recordLog } from "@/lib/store";

function clientIp(req: Request) {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1"
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const challengeToken = String(body?.challengeToken ?? "");
    const code = String(body?.code ?? "");
    const uid = await verifyChallenge(challengeToken);
    if (!uid) return NextResponse.json({ error: "Challenge expired or invalid" }, { status: 401 });
    const user = findUserById(uid);
    if (!user || !user.totpEnabled || !user.totpSecret) {
      return NextResponse.json({ error: "2FA not configured" }, { status: 400 });
    }
    if (!verifyTotp(user.totpSecret, code)) {
      recordLog("warn", "auth-service", `Invalid TOTP code for ${user.email}`);
      return NextResponse.json({ error: "Invalid verification code" }, { status: 401 });
    }

    const token = await issueSession(user, true);
    const ip = clientIp(req);
    recordLog("info", "auth-service", `Session created for ${user.email} from ${ip} (TOTP)`);
    const emailRes = await sendLoginAlertEmail(user.email, user.name, {
      ip,
      userAgent: req.headers.get("user-agent") ?? "unknown",
      method: "password+totp",
    });

    const res = NextResponse.json({ ok: true, user: sanitizeUser(user), emailSent: emailRes.success });
    res.cookies.set("aegis_session", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 8,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch (e: unknown) {
    return NextResponse.json({ error: (e as Error)?.message ?? "Verification failed" }, { status: 400 });
  }
}
