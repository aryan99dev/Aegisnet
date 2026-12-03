"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

export function BootLoader() {
  const [visible, setVisible] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current) return;

    const tl = gsap.timeline({
      onComplete: () => setVisible(false),
    });

    tl.fromTo(
      ".boot-mark",
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }
    )
      .fromTo(
        ".boot-line-fill",
        { scaleX: 0 },
        { scaleX: 1, duration: 0.9, ease: "power2.inOut" },
        "-=0.1"
      )
      .to(".boot-overlay", { opacity: 0, duration: 0.45, ease: "power2.inOut" }, "+=0.1");

    return () => {
      tl.kill();
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      className="boot-overlay fixed inset-0 z-[100] grid place-items-center bg-bg"
      aria-hidden
    >
      <div className="grid-bg absolute inset-0 opacity-60" />
      <div className="relative flex w-56 flex-col items-center gap-5">
        <span className="boot-mark font-display text-2xl font-semibold tracking-tight text-ink">
          Aegisnet
        </span>
        <div className="h-px w-full overflow-hidden bg-border">
          <div className="boot-line-fill h-full w-full origin-left bg-accent" />
        </div>
        <span className="boot-mark text-[11px] uppercase tracking-[0.2em] text-muted">
          Securing the perimeter
        </span>
      </div>
    </div>
  );
}
