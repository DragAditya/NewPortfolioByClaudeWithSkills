"use client";

import { useEffect, useRef, useState } from "react";
import { person } from "@/lib/content";
import { finePointer, reducedMotion } from "@/lib/motion";

const chapters = [
  { id: "intro", label: "Intro" },
  { id: "work", label: "Work" },
  { id: "proof", label: "Proof" },
  { id: "contact", label: "Contact" },
];

export default function Chrome() {
  const [active, setActive] = useState("intro");
  const cursor = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLSpanElement>(null);

  // Chapter rail: whichever chapter covers the middle of the screen.
  useEffect(() => {
    const els = chapters
      .map((c) => document.getElementById(c.id))
      .filter((el): el is HTMLElement => Boolean(el));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id || "more");
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    // "Also built" sits between Proof and Contact and has no rail entry.
    const more = document.querySelector(".more");
    if (more) io.observe(more);
    return () => io.disconnect();
  }, []);

  // Hide the top bar while scrolling down through the page, bring it back on the way up.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const el = nav.current;
        if (el) {
          // Hide only while moving down, show again only on a real move up.
          if (y > last + 2 && y > 160) el.classList.add("away");
          else if (y < last - 6 || y <= 160) el.classList.remove("away");
          el.classList.toggle("solid", y > 80);
        }
        last = y;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Context cursor and magnetic buttons, only for a real mouse.
  useEffect(() => {
    if (!finePointer()) return;
    const c = cursor.current;
    const t = tag.current;
    if (!c || !t) return;
    let x = -100;
    let y = -100;
    let cx = x;
    let cy = y;
    let raf = 0;
    const still = reducedMotion();

    const loop = () => {
      cx += (x - cx) * (still ? 1 : 0.28);
      cy += (y - cy) * (still ? 1 : 0.28);
      c.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.1 ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      c.classList.add("on");
      if (!raf) raf = requestAnimationFrame(loop);
      const target = (e.target as HTMLElement).closest<HTMLElement>("[data-cursor]");
      const label = target?.dataset.cursor ?? "";
      if (t.textContent !== label) t.textContent = label;
      c.classList.toggle("has-tag", label.length > 0);
    };
    const relabel = () => {
      const under = document.elementFromPoint(x, y) as HTMLElement | null;
      const label = under?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? "";
      if (t.textContent !== label) t.textContent = label;
      c.classList.toggle("has-tag", label.length > 0);
    };
    let scrollPending = false;
    const onScrollLabel = () => {
      if (scrollPending) return;
      scrollPending = true;
      requestAnimationFrame(() => {
        scrollPending = false;
        relabel();
      });
    };
    window.addEventListener("scroll", onScrollLabel, { passive: true });
    const onLeave = () => c.classList.remove("on");
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    // Magnetic: a small pull toward the pointer, released on leave.
    const mags = Array.from(document.querySelectorAll<HTMLElement>("[data-magnetic]"));
    const offs: Array<() => void> = [];
    if (!still) {
      for (const m of mags) {
        const move = (e: PointerEvent) => {
          const r = m.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height / 2);
          m.style.transform = `translate3d(${dx * 0.22}px, ${dy * 0.3}px, 0)`;
          m.style.transition = "transform 0.12s linear";
        };
        const leave = () => {
          m.style.transform = "";
          m.style.transition = "transform 0.5s cubic-bezier(0.22,0.61,0.36,1)";
        };
        m.addEventListener("pointermove", move);
        m.addEventListener("pointerleave", leave);
        offs.push(() => {
          m.removeEventListener("pointermove", move);
          m.removeEventListener("pointerleave", leave);
        });
      }
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScrollLabel);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      offs.forEach((f) => f());
    };
  }, []);

  return (
    <>
      <a className="skip" href="#work">
        Skip to the work
      </a>
      <header className="nav" ref={nav}>
        <a className="name" href="#intro">
          {person.name}
        </a>
        <nav aria-label="Sections">
          <ul>
            <li>
              <a href="#work">Work</a>
            </li>
            <li>
              <a href="#proof">Proof</a>
            </li>
            <li>
              <a href="#contact">Contact</a>
            </li>
          </ul>
        </nav>
        <a className="pill cv" href={person.resume} target="_blank" rel="noopener noreferrer" data-magnetic data-cursor="Open the PDF">
          Résumé <span aria-hidden="true">↗</span>
        </a>
      </header>

      <nav aria-label="Chapters">
        <ol className={active === "proof" ? "rail on-light" : "rail"}>
          {chapters.map((c) => (
            <li key={c.id}>
              <a href={`#${c.id}`} aria-current={active === c.id ? "true" : undefined}>
                {c.label}
                <i aria-hidden="true" />
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="cursor" ref={cursor} aria-hidden="true">
        <div className="dot" />
        <span className="tag" ref={tag} />
      </div>
    </>
  );
}
