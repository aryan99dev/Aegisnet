"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type User = { id: string; email: string; name: string; role: string; totpEnabled: boolean; createdAt: string };
type SystemInfo = {
  emailAlerts: boolean;
  emailConfigured: boolean;
  alertRecipient: string;
  store: string;
  runtime: string;
  platform: string;
  events: number;
  users: number;
};

export default function SettingsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [system, setSystem] = useState<SystemInfo | null>(null);
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setUser(d.user)).catch(() => {});
    fetch("/api/system").then((r) => r.json()).then((d) => setSystem(d)).catch(() => {});
  }, []);

  async function startSetup() {
    setErr(""); setMsg("");
    const res = await fetch("/api/auth/2fa/setup", { method: "POST" });
    const data = await res.json();
    if (!res.ok) { setErr(data.error ?? "Setup failed"); return; }
    setSetup({ secret: data.secret, qr: data.qr });
  }

  async function enable2fa() {
    setErr(""); setMsg("");
    const res = await fetch("/api/auth/2fa/enable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = await res.json();
    if (!res.ok) { setErr(data.error ?? "Enable failed"); return; }
    setMsg("Two-factor authentication enabled.");
    setSetup(null); setCode("");
    const r = await fetch("/api/auth/me"); const d = await r.json(); setUser(d.user);
  }

  async function disable2fa() {
    setErr(""); setMsg("");
    const res = await fetch("/api/auth/2fa/disable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw, code: disableCode }),
    });
    const data = await res.json();
    if (!res.ok) { setErr(data.error ?? "Disable failed"); return; }
    setMsg("Two-factor authentication disabled.");
    setPw(""); setDisableCode("");
    const r = await fetch("/api/auth/me"); const d = await r.json(); setUser(d.user);
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <Card>
        <CardHeader title="Profile" subtitle="Account details" />
        {user ? (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-border pb-2">
              <span className="text-muted">Name</span>
              <span>{user.name}</span>
            </div>
            <div className="flex justify-between border-b border-border pb-2">
              <span className="text-muted">Email</span>
              <span>{user.email}</span>
            </div>
            <div className="flex justify-between border-b border-border pb-2">
              <span className="text-muted">Role</span>
              <span>{user.role}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">2FA</span>
              <Badge tone={user.totpEnabled ? "success" : "muted"}>
                {user.totpEnabled ? "Enabled" : "Disabled"}
              </Badge>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">Loading...</p>
        )}
      </Card>

      <Card>
        <CardHeader title="Two-factor authentication" subtitle="Secure your account with a TOTP authenticator" />
        {user?.totpEnabled ? (
          <div className="space-y-4">
            <p className="text-sm text-muted">2FA is enabled. To disable, verify your password and current code.</p>
            <input
              type="password"
              placeholder="Password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              className="w-full border-b border-border bg-transparent px-0 py-2 text-ink outline-none focus:border-accent"
            />
            <input
              placeholder="6-digit code"
              value={disableCode}
              onChange={(e) => setDisableCode(e.target.value)}
              className="w-full border-b border-border bg-transparent px-0 py-2 text-ink outline-none focus:border-accent"
            />
            <button onClick={disable2fa} className="rounded-md border border-border px-4 py-2 text-sm text-ink hover:bg-surface-2">
              Disable 2FA
            </button>
          </div>
        ) : setup ? (
          <div className="space-y-4">
            <p className="text-sm text-muted">Scan this QR code with your authenticator app.</p>
            <Image src={setup.qr} alt="2FA QR" width={160} height={160} className="border border-border" unoptimized />
            <p className="font-mono text-xs text-muted break-all">{setup.secret}</p>
            <input
              placeholder="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full border-b border-border bg-transparent px-0 py-2 text-ink outline-none focus:border-accent"
            />
            <button onClick={enable2fa} className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-bg hover:opacity-90">
              Enable 2FA
            </button>
          </div>
        ) : (
          <button onClick={startSetup} className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-bg hover:opacity-90">
            Set up 2FA
          </button>
        )}
        {msg && <p className="mt-3 text-sm text-success">{msg}</p>}
        {err && <p className="mt-3 text-sm text-danger">{err}</p>}
      </Card>

      <Card>
        <CardHeader title="Runtime" subtitle="Measured from this process and host" />
        <div className="space-y-4 text-sm">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <p className="font-medium">Email alerts</p>
              <p className="text-xs text-muted">Alert notifications and sign-in emails</p>
            </div>
            <Badge tone={system?.emailAlerts ? "success" : "warning"}>
              {system ? (system.emailAlerts ? "Enabled" : system.emailConfigured ? "No recipient" : "Disabled") : "…"}
            </Badge>
          </div>
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <p className="font-medium">Alert recipient</p>
              <p className="text-xs text-muted">ALERT_EMAIL from environment</p>
            </div>
            <span className="text-muted">{system?.alertRecipient ?? "…"}</span>
          </div>
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <p className="font-medium">Event store</p>
              <p className="text-xs text-muted">Persisted audit data</p>
            </div>
            <span className="font-mono text-xs text-muted">{system?.store ?? "…"}</span>
          </div>
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <p className="font-medium">Runtime</p>
              <p className="text-xs text-muted">{system?.platform ?? "…"}</p>
            </div>
            <span className="text-muted">{system?.runtime ?? "…"}</span>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Recorded events</p>
              <p className="text-xs text-muted">{system?.users ?? 0} account(s) · session timeout 8h</p>
            </div>
            <span className="text-muted">{system?.events ?? 0}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
