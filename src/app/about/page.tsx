"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function AboutPage() {
  useEffect(() => {
    // 1. Page load entrance animation
    const tl1 = gsap.timeline({ defaults: { duration: 1, ease: "power3.out" } });

    tl1.from(".brand-h1", { y: -40, opacity: 0 })
      .from(".tagline", { y: 20, opacity: 0, delay: -0.2 })
      .from(".features-grid > *", {
        y: 40,
        opacity: 0,
        stagger: 0.2,
        delay: -0.4,
      });

    // 2. Infinity scroll animation for the decorative bg shapes
    const tl2 = gsap.timeline({
      repeat: -1,
      ease: "none",
    });
    tl2.to(".bg-shape-1", {
      x: -50,
      duration: 20,
      ease: "linear",
    });
    tl2.to(".bg-shape-2", {
      y: 50,
      duration: 25,
      ease: "linear",
      delay: -5,
    });
    tl2.to(".bg-shape-3", {
      rotate: 360,
      duration: 30,
      ease: "linear",
      transformOrigin: "center center",
    });
    ScrollTrigger.create({
      animation: tl2,
      trigger: ".infinity-container",
      start: "top center",
      end: "bottom center",
    });

    // 3. SVG path stroke draw animation
    const tl3 = gsap.timeline({
      scrollTrigger: {
        trigger: ".svg-animation",
        start: "top 80%",
        toggleActions: "play reverse play reverse",
      },
    });
    tl3.from(
      ".svg-path",
      {
        strokeDasharray: 200,
        strokeDashoffset: 200,
        duration: 2,
        ease: "power2.out",
      },
      "<"
    );

    return () => {
      tl1.kill();
      tl2.kill();
      tl3.kill();
    };
  }, []);

  return (
    <section className="min-h-screen bg-gray-900 text-white py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="brand-h1 text-5xl font-extrabold tracking-tight fraunces mb-6">
          Aegisnet
        </div>
        <p className="text-xl text-gray-300 mb-12 tagline">
          Modern SOC console replacing demo auth with real security
        </p>

        <div className="features-grid grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="feature-card bg-white/5 backdrop-blur[p-6 rounded-2xl]">
            <div className="w-12 h-12 bg-indigo-600/20 rounded-xl flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-indigo-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 7l10 5 10-5" />
                <path d="M7 10l5 10 5-10" />
                <path d="M2 12l5 10 5-10" />
                <path d="M12 17l5 10 5-10" />
                <path d="M17 10l5 10 5-10" />
              </svg>
            </div>
            <h3 className="text-xl font-medium mb-2">Real Authentication</h3>
            <p className="text-gray-400 text-sm">
              JWT sessions with bcrypt password hashing — no more demo credentials.
            </p>
          </div>

          <div className="feature-card bg-white/5 backdrop-blur[p-6 rounded-2xl]">
            <div className="w-12 h-12 bg-indigo-600/20 rounded-xl flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-indigo-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                <path d="M16 14s1.5-2 4-2 4 2 4 2" />
                <line x1="9" y1="9" x2="9.01" y2="9" />
                <line x1="15" y1="9" x2="15.01" y2="9" />
              </svg>
            </div>
            <h3 className="text-xl font-medium mb-2">TOTP 2FA</h3>
            <p className="text-gray-400 text-sm">
              Time-based one-time passwords with QR code enrollment.
            </p>
          </div>

          <div className="feature-card bg-white/5 backdrop-blur[p-6 rounded-2xl]">
            <div className="w-12 h-12 bg-indigo-600/20 rounded-xl flex items-center justify-center mb-4">
              <svg
                className="w-6 h-6 text-indigo-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <h3 className="text-xl font-medium mb-2">Alert Triage</h3>
            <p className="text-gray-400 text-sm">
              Quick actions for approve, dismiss, or escalate security alerts.
            </p>
          </div>
        </div>

        <div className="infinity-container relative mt-16 overflow-hidden">
          <div className="bg-shape-1 absolute -top-4 -left-4 w-64 h-64 rounded-full bg-indigo-500/20 opacity-50 blur-lg" />
          <div className="bg-shape-2 absolute bottom-0 right-0 w-40 h-40 rounded-full bg-indigo-500/20 opacity-50 blur-lg" />
          <div className="bg-shape-3 absolute -bottom -left-2 w-20 h-20 rounded-full bg-indigo-500/20 opacity-50 blur-lg" />
          <svg
            className="svg-animation w-64 h-64 absolute inset-0 pointer-events-none"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              className="svg-path"
              d="M2 12l10 5 10-5-10-5z"
              stroke="none"
            />
          </svg>
        </div>

        <div className="mt-20 pro-stack text-sm text-gray-400">
          <h3 className="font-medium mb-2 fraunces">How it works</h3>
          <ol className="list-decimal list-inside space-y-3 max-w-xl">
            <li>
              User registers with a strong password (≥8 chars, upper/lower, number, symbol).
            </li>
            <li>
              Password is bcrypt-hashed and stored in .data/users.json (gitignored).
            </li>
            <li>
              On login, if TOTP is enabled, a 5‑minute challenge JWT is issued; the user
              enters the TOTP code to complete the session.
            </li>
            <li>
              Alerts are listed with filters; triage actions (approve/dismiss/escalate)
              POST to /api/alerts/[id]/action and update local state instantly.
            </li>
            <li>
              Every login sends a sign-in notification email, and new alerts are
              emailed to ALERT_EMAIL (optional; set RESEND_API_KEY and ALERT_EMAIL).
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
