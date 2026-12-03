import type { Alert } from "./data";

export type EmailResult = {
  success: boolean;
  skipped?: boolean;
  error?: string | null;
  data?: unknown;
};

type SendInput = { to: string; subject: string; html: string };

async function sendEmail({ to, subject, html }: SendInput): Promise<EmailResult> {
  if (!process.env.RESEND_API_KEY) {
    console.warn("RESEND_API_KEY not set – skipping email to", to);
    return { success: true, skipped: true };
  }

  try {
    const resend = new (await import("resend")).Resend(process.env.RESEND_API_KEY);
    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || "onboarding@resend.dev",
      to: [to],
      subject,
      html,
    });
    if (error) throw error;
    return { success: true, data };
  } catch (e: unknown) {
    const err = e instanceof Error ? e : new Error(String(e));
    console.error("Email failed:", err.message);
    return { success: false, error: err.message };
  }
}

function shell(title: string, body: string) {
  return `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#f4f4f5;padding:40px 20px;">
      <div style="background:#ffffff;padding:32px;border:1px solid #e4e4e7;">
        <p style="margin:0 0 24px;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#6366f1;">Aegisnet</p>
        <h1 style="margin:0 0 16px;font-size:22px;color:#18181b;">${title}</h1>
        ${body}
      </div>
      <p style="margin:24px 0 0;font-size:11px;color:#71717a;text-align:center;">Aegisnet · network defense console</p>
    </div>
  `;
}

export async function sendWelcomeEmail(toEmail: string, name: string): Promise<EmailResult> {
  return sendEmail({
    to: toEmail,
    subject: "Welcome to Aegisnet – your account is ready",
    html: shell(
      `Welcome, ${name || "analyst"}!`,
      `
        <p style="color:#52525b;font-size:15px;line-height:1.6;">Your Aegisnet account is active. The console gives you alert triage, live host telemetry, incident tracking, and service logs in one place.</p>
        <p style="color:#52525b;font-size:15px;line-height:1.6;">For stronger protection, enroll TOTP two-factor authentication from Settings.</p>
      `
    ),
  });
}

export type LoginMeta = {
  ip: string;
  userAgent: string;
  method: "password" | "password+totp";
  at?: string;
};

export async function sendLoginAlertEmail(
  toEmail: string,
  name: string,
  meta: LoginMeta
): Promise<EmailResult> {
  const at = meta.at ?? new Date().toISOString();
  return sendEmail({
    to: toEmail,
    subject: "New sign-in to your Aegisnet account",
    html: shell(
      "New sign-in detected",
      `
        <p style="color:#52525b;font-size:15px;line-height:1.6;">Hi ${name || "analyst"}, a sign-in to your Aegisnet account just succeeded.</p>
        <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:13px;color:#3f3f46;">
          <tr><td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#71717a;">Time</td><td style="padding:8px 0;border-top:1px solid #e4e4e7;text-align:right;">${new Date(at).toLocaleString()}</td></tr>
          <tr><td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#71717a;">IP address</td><td style="padding:8px 0;border-top:1px solid #e4e4e7;text-align:right;">${meta.ip}</td></tr>
          <tr><td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#71717a;">Method</td><td style="padding:8px 0;border-top:1px solid #e4e4e7;text-align:right;">${meta.method}</td></tr>
          <tr><td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#71717a;">Device</td><td style="padding:8px 0;border-top:1px solid #e4e4e7;text-align:right;word-break:break-all;">${meta.userAgent || "unknown"}</td></tr>
        </table>
        <p style="color:#71717a;font-size:13px;line-height:1.6;">If this wasn't you, change your password and review active alerts immediately.</p>
      `
    ),
  });
}

export async function sendAlertEmail(alert: Alert, fallbackTo?: string): Promise<EmailResult> {
  const to = process.env.ALERT_EMAIL || fallbackTo;
  if (!to) {
    console.warn("ALERT_EMAIL not set – skipping alert email");
    return { success: true, skipped: true };
  }
  return sendEmail({
    to,
    subject: `[Aegisnet] ${alert.severity.toUpperCase()} alert: ${alert.title}`,
    html: shell(
      `${alert.severity.toUpperCase()} alert on ${alert.asset}`,
      `
        <p style="color:#52525b;font-size:15px;line-height:1.6;">${alert.summary}</p>
        <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:13px;color:#3f3f46;">
          <tr><td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#71717a;">Alert</td><td style="padding:8px 0;border-top:1px solid #e4e4e7;text-align:right;">${alert.id}</td></tr>
          <tr><td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#71717a;">Source</td><td style="padding:8px 0;border-top:1px solid #e4e4e7;text-align:right;">${alert.source}</td></tr>
          <tr><td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#71717a;">Asset</td><td style="padding:8px 0;border-top:1px solid #e4e4e7;text-align:right;">${alert.asset}</td></tr>
          <tr><td style="padding:8px 0;border-top:1px solid #e4e4e7;color:#71717a;">Detected</td><td style="padding:8px 0;border-top:1px solid #e4e4e7;text-align:right;">${new Date(alert.createdAt).toLocaleString()}</td></tr>
        </table>
        <p style="color:#71717a;font-size:13px;line-height:1.6;">Open the console to acknowledge or resolve this alert.</p>
      `
    ),
  });
}
