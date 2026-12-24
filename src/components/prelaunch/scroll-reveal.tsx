"use client";

import { type ReactNode, useEffect, useRef } from "react";

type Props = { className: "calc" | "sample" | "sheet"; children: ReactNode };

export function ScrollReveal({ className, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const card = ref.current;
    if (!card || !window.IntersectionObserver) return;
    const panel = card.closest(".promise,.lease") ?? card;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const threshold = className === "calc" ? 0.58 : 0.26;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= threshold)
          card.classList.replace("pending", "reveal");
      },
      { threshold },
    );
    // Use the stationary panel so a moving card cannot retrigger itself.
    const reset = () => {
      if (
        card.classList.contains("reveal") &&
        panel.getBoundingClientRect().top >= window.innerHeight
      ) {
        card.classList.replace("reveal", "pending");
      }
    };
    const setup = () => {
      observer.disconnect();
      card.classList.remove("pending", "reveal");
      if (reduced.matches) return;
      if (
        card.getBoundingClientRect().top >= window.innerHeight ||
        className === "calc"
      ) {
        card.classList.add("pending");
      }
      observer.observe(card);
    };
    setup();
    reduced.addEventListener("change", setup);
    window.addEventListener("scroll", reset, { passive: true });
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", setup);
      window.removeEventListener("scroll", reset);
    };
  }, [className]);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
