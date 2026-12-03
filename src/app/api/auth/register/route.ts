import { NextResponse } from "next/server";
import { createUser, issueSession, sanitizeUser, validatePasswordStrength } from "@/lib/auth";
import { sendWelcomeEmail } from "@/lib/email";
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
    const email = String(body?.email ?? "").trim();
    const password = String(body?.password ?? "");
    const name = String(body?.name ?? "");
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 });
    }
    const check = validatePasswordStrength(password);
    if (!check.valid) {
      return NextResponse.json({ error: "Weak password", details: check.errors }, { status: 400 });
    }
    const user = await createUser({ email, password, name });
    const token = await issueSession(user, true);

    recordLog("info", "auth-service", `Account created for ${user.email} from ${clientIp(req)}`);
    const emailRes = await sendWelcomeEmail(email, name);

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
    return NextResponse.json({ error: (e as Error)?.message ?? "Registration failed" }, { status: 400 });
  }
}
