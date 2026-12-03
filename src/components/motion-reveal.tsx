"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";

export function MotionReveal({
  children,
  className,
  selector = "[data-reveal]",
}: {
  children: ReactNode;
  className?: string;
  selector?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      gsap.from(selector, {
        y: 24,
        opacity: 0,
        duration: 0.75,
        stagger: 0.07,
        ease: "power3.out",
      });
    }, ref);
    return () => ctx.revert();
  }, [selector]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
