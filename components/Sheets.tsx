"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { lowPower, reducedMotion } from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger);

/**
 * Chapter changes. Each new chapter arrives as a sheet that slides up over
 * the last one, while the last one sinks back, shrinks into a rounded card
 * and dims. Runs after the sections have created their pins.
 */
export default function Sheets() {
  useEffect(() => {
    if (reducedMotion()) return;
    // Phones, tablets and weak machines: plain scrolling, nothing scrubbed.
    if (lowPower() || window.innerWidth < 900) return;
    const ctx = gsap.context(() => {
      const pairs: Array<{ back: string; sheet: string; edge: string }> = [
        { back: ".hero", sheet: "#work", edge: ".work-intro" },
        { back: ".works > .slides, .works > .wbar", sheet: "#proof", edge: "#proof" },
        { back: ".proof > .left, .proof > .coin-stage", sheet: ".more", edge: ".more" },
      ];
      for (const { back, sheet, edge } of pairs) {
        const sheetEl = document.querySelector<HTMLElement>(sheet);
        const edgeEl = document.querySelector<HTMLElement>(edge);
        const backEls = gsap.utils.toArray<HTMLElement>(back);
        if (!sheetEl || !edgeEl || !backEls.length) continue;
        const trigger = { trigger: sheetEl, start: "top bottom", end: "top top", scrub: true };
        gsap.fromTo(
          backEls,
          { y: 0, scale: 1, opacity: 1 },
          { y: () => window.innerHeight * 0.55, scale: 0.9, opacity: 0.25, ease: "none", transformOrigin: "50% 0%", scrollTrigger: trigger },
        );
        gsap.fromTo(edgeEl, { borderTopLeftRadius: 36, borderTopRightRadius: 36 }, { borderTopLeftRadius: 0, borderTopRightRadius: 0, ease: "power1.in", scrollTrigger: trigger });
      }
    });
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => {
      window.clearTimeout(id);
      ctx.revert();
    };
  }, []);
  return null;
}
