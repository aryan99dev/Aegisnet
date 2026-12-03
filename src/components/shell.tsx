"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/app", label: "Overview" },
  { href: "/app/threats", label: "Threats" },
  { href: "/app/network", label: "Network" },
  { href: "/app/incidents", label: "Incidents" },
  { href: "/app/logs", label: "Logs" },
  { href: "/app/settings", label: "Settings" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-56 transform border-r border-border bg-bg transition-transform md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 items-center gap-2 border-b border-border px-5">
          <span className="font-display text-lg font-semibold tracking-tight">Aegisnet</span>
        </div>
        <nav className="flex flex-col gap-0.5 p-3">
          {nav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                data-active={active}
                className={cn(
                  "nav-item rounded-md px-3 py-2 text-sm transition-colors",
                  active ? "bg-surface text-ink" : "text-muted hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 border-t border-border p-4 text-xs text-muted">
          v1.0
        </div>
      </aside>

      {open && (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-bg/90 px-4 backdrop-blur md:px-6">
          <div className="flex items-center gap-3">
            <button
              className="rounded-md p-2 text-muted hover:text-ink md:hidden"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden>
                <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            <p className="font-mono text-xs text-muted">
              <span className="text-accent">~/aegisnet</span>
              <span className="mx-1">$</span>
              <span className="text-ink">
                {nav.find((n) => n.href === pathname)?.label ?? "Overview"}
              </span>
              <span className="terminal-caret" />
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 font-mono text-xs text-muted sm:flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" />
              live
            </span>
            <form action="/api/auth/logout" method="post">
              <button className="text-xs text-muted hover:text-ink">Sign out</button>
            </form>
          </div>
        </header>
        <main className="flex-1 p-6 md:p-10">{children}</main>
      </div>
    </div>
  );
}
