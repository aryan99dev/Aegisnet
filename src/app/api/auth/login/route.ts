import { NextResponse } from "next/server";
import { findUserByEmail, verifyPassword, issueSession, issueChallenge, sanitizeUser } from "@/lib/auth";
import { sendLoginAlertEmail, sendAlertEmail } from "@/lib/email";
import { createAlert, getPrimaryEmail, recordLog } from "@/lib/store";

function clientIp(req: Request) {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1"
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body?.email ?? "").trim();
    const password = String(body?.password ?? "");
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 });
    }

    const ip = clientIp(req);
    const userAgent = req.headers.get("user-agent") ?? "unknown";
    const user = findUserByEmail(email);
    const ok = user ? await verifyPassword(password, user.passwordHash) : false;

    if (!user || !ok) {
      recordLog("warn", "auth-service", `Failed sign-in for ${email || "unknown"} from ${ip}`);
      const alert = createAlert({
        title: "Failed sign-in attempt",
        source: "IAM",
        severity: "medium",
        asset: "auth-svc",
        summary: `A sign-in attempt for ${email || "an unknown account"} failed from ${ip}. Review if repeated failures indicate credential stuffing.`,
      });
      await sendAlertEmail(alert, getPrimaryEmail() ?? undefined);
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    if (user.totpEnabled) {
      const challengeToken = await issueChallenge(user);
      recordLog("info", "auth-service", `Password verified for ${user.email}; TOTP challenge issued`);
      return NextResponse.json({ requires2fa: true, challengeToken });
    }

    const token = await issueSession(user, true);
    recordLog("info", "auth-service", `Session created for ${user.email} from ${ip}`);
    const emailRes = await sendLoginAlertEmail(user.email, user.name, {
      ip,
      userAgent,
      method: "password",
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
    return NextResponse.json({ error: (e as Error)?.message ?? "Sign in failed" }, { status: 400 });
  }
}
