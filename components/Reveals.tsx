"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reducedMotion } from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger);

/** Wraps every character of a heading in a mask so it can rise into view. */
function split(el: HTMLElement) {
  if (el.dataset.done) return gsap.utils.toArray<HTMLElement>(".sc > span", el);
  const text = el.textContent ?? "";
  el.setAttribute("aria-label", text.trim());
  el.textContent = "";
  const words = text.trim().split(/\s+/);
  words.forEach((word, wi) => {
    const w = document.createElement("span");
    w.className = "sw";
    w.setAttribute("aria-hidden", "true");
    for (const ch of word) {
      const m = document.createElement("span");
      m.className = "sc";
      const c = document.createElement("span");
      c.textContent = ch;
      m.appendChild(c);
      w.appendChild(m);
    }
    el.appendChild(w);
    if (wi < words.length - 1) el.appendChild(document.createTextNode(" "));
  });
  el.dataset.done = "1";
  return gsap.utils.toArray<HTMLElement>(".sc > span", el);
}

/**
 * Page-wide motion that isn't tied to one section: headings rise in letter
 * by letter, blocks and list rows slide up as they arrive, and a thin line at
 * the top shows how far down the page you are.
 */
export default function Reveals() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
        const chars = split(el);
        gsap.fromTo(
          chars,
          { yPercent: 115, rotate: 6 },
          {
            yPercent: 0,
            rotate: 0,
            duration: 1.1,
            ease: "power4.out",
            stagger: 0.022,
            scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" },
          },
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-rise]").forEach((el) => {
        gsap.from(el, {
          y: 34,
          autoAlpha: 0,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 92%", toggleActions: "play none none reverse" },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-stagger]").forEach((list) => {
        gsap.from(list.children, {
          y: 40,
          autoAlpha: 0,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.07,
          scrollTrigger: { trigger: list, start: "top 88%", toggleActions: "play none none reverse" },
        });
      });

      if (bar.current) {
        gsap.fromTo(
          bar.current,
          { scaleX: 0 },
          { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } },
        );
      }
    });
    // Measure again once everything above has been laid out.
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 300);
    return () => {
      window.clearTimeout(id);
      ctx.revert();
    };
  }, []);

  return <div className="progress" ref={bar} aria-hidden="true" />;
}
