import type { Metadata } from "next";
import { AboutConsole } from "@/components/about-console";

export const metadata: Metadata = {
  title: "About — Aegisnet",
  description:
    "How Aegisnet handles bcrypt + JWT + TOTP authentication, alert triage, incident escalation, and live host telemetry.",
};

export default function AboutPage() {
  return <AboutConsole />;
}
