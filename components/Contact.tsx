"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { person } from "@/lib/content";
import { reducedMotion } from "@/lib/motion";
import { getLenis } from "@/lib/scroll";

gsap.registerPlugin(ScrollTrigger);

export default function Contact() {
  const section = useRef<HTMLElement>(null);
  const flood = useRef<HTMLDivElement>(null);
  const waves = useRef<HTMLCanvasElement>(null);

  // The blue dot opens into a circle that fills the page. It is drawn as a
  // clip-path, so its edge stays sharp at every size.
  useEffect(() => {
    const sec = section.current;
    const dot = flood.current;
    if (!sec || !dot || reducedMotion()) return;
    sec.classList.add("flooding");
    const inner = sec.querySelector(".inner");
    const at = () => {
      const pad = parseFloat(getComputedStyle(sec).getPropertyValue("--pad")) || 64;
      return `${pad}px 180px`;
    };
    const tween = gsap.fromTo(
      dot,
      { clipPath: () => `circle(7px at ${at()})` },
      {
        clipPath: () => `circle(${Math.hypot(sec.clientWidth, sec.clientHeight) * 1.05}px at ${at()})`,
        ease: "power2.in",
        scrollTrigger: { trigger: sec, start: "top 85%", end: "top 5%", scrub: true, invalidateOnRefresh: true },
      },
    );
    const fade = gsap.from(inner, {
      opacity: 0,
      y: 30,
      ease: "power2.out",
      scrollTrigger: { trigger: sec, start: "top 30%", end: "top top", scrub: 0.5 },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      fade.scrollTrigger?.kill();
      fade.kill();
      sec.classList.remove("flooding");
      gsap.set([dot, inner], { clearProps: "all" });
    };
  }, []);

  // Water lines: they swell on their own, part around the pointer, and
  // every movement or click sends a ripple across them.
  useEffect(() => {
    const canvas = waves.current;
    const sec = section.current;
    if (!canvas || !sec) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = reducedMotion();
    let W = 0;
    let H = 0;
    let dpr = 1;
    let mx = -9999;
    let my = -9999;
    let near = 0;
    let nearTarget = 0;
    let swell = 0;
    let raf = 0;
    let visible = false;
    let lastRipple = 0;
    const t0 = performance.now();
    let prev = t0;
    const ripples: { x: number; y: number; age: number; power: number }[] = [];

    const size = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width;
      H = r.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    };

    const LINES = 15;
    const draw = (now: number) => {
      raf = 0;
      const t = still ? 0 : (now - t0) / 1000;
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      near += (nearTarget - near) * (1 - Math.pow(0.01, dt));
      const v = Math.min(1, Math.abs(getLenis()?.velocity ?? 0) / 40);
      swell += (v - swell) * (1 - Math.pow(0.05, dt));
      for (const r of ripples) r.age += dt;
      while (ripples.length && ripples[0].age > 3) ripples.shift();

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = "#F5F2EC";
      const gap = (H - 50) / (LINES - 1);
      const step = W < 700 ? 8 : 6;
      for (let k = 0; k < LINES; k++) {
        const base = 25 + k * gap;
        const depth = k / (LINES - 1);
        const amp = (5 + depth * 9) * (1 + swell * 1.6);
        ctx.globalAlpha = 0.35 + depth * 0.55;
        ctx.lineWidth = 0.9 + depth * 0.7;
        ctx.beginPath();
        for (let X = -step; X <= W + step; X += step) {
          let y =
            base +
            amp * (0.62 * Math.sin(X * 0.0062 + t * 0.9 + k * 0.55) + 0.38 * Math.sin(X * 0.0141 - t * 1.35 + k * 1.3)) +
            3 * Math.sin(X * 0.031 + t * 2.1 + k * 2.1) * depth;
          // Lines part around the pointer, like water pushed aside.
          if (near > 0.01) {
            const dx = X - mx;
            const dy = base - my;
            const fall = Math.exp(-(dx * dx) / 22000 - (dy * dy) / 5200);
            y += Math.sign(dy || 1) * 26 * fall * near;
          }
          for (const r of ripples) {
            const dx = X - r.x;
            const dy = base - r.y;
            const d = Math.sqrt(dx * dx + dy * dy);
            const front = r.age * 320;
            const band = d - front;
            if (band > -160 && band < 40) {
              y += r.power * 14 * Math.sin(band * 0.06) * Math.exp(-r.age * 1.4) * Math.exp(-(band * band) / 6000);
            }
          }
          if (X === -step) ctx.moveTo(X, y);
          else ctx.lineTo(X, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (visible && !still) raf = requestAnimationFrame(draw);
    };

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const onMove = (e: PointerEvent) => {
      const [x, y] = local(e);
      const speed = Math.hypot(x - mx, y - my);
      mx = x;
      my = y;
      nearTarget = y > -60 && y < H + 60 ? 1 : 0;
      const now = performance.now();
      if (nearTarget && speed > 18 && now - lastRipple > 140) {
        ripples.push({ x, y, age: 0, power: Math.min(1, speed / 90) });
        lastRipple = now;
        if (ripples.length > 12) ripples.shift();
      }
      if (still) draw(now);
    };
    const onDown = (e: PointerEvent) => {
      const [x, y] = local(e);
      if (y < -60 || y > H + 60) return;
      ripples.push({ x, y, age: 0, power: 1.6 });
    };
    const onLeave = () => {
      nearTarget = 0;
    };
    size();
    draw(performance.now());
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      size();
      draw(performance.now());
    });
    ro.observe(canvas);
    sec.addEventListener("pointermove", onMove, { passive: true });
    sec.addEventListener("pointerdown", onDown);
    sec.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      sec.removeEventListener("pointermove", onMove);
      sec.removeEventListener("pointerdown", onDown);
      sec.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(person.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="contact" id="contact" ref={section} aria-labelledby="contact-title">
      <div className="flood" ref={flood} aria-hidden="true" />
      <canvas ref={waves} aria-hidden="true" data-cursor="Make a wave" />
      <div className="inner">
        <p className="kick mono" data-rise>
          {person.status}
        </p>
        <h2 id="contact-title" data-split>
          Got a role that fits?
        </h2>
        <div className="mailrow" data-rise>
          <a className="mail" href={`mailto:${person.email}`} data-cursor="Write to me">
            <span>{person.email}</span>
          </a>
          <button type="button" className="copy mono" onClick={copy} data-magnetic data-cursor="Copy the address">
            {copied ? "Copied" : "Copy"}
          </button>
          <span className="sr-only" aria-live="polite">
            {copied ? "Email address copied" : ""}
          </span>
        </div>
        <div className="clinks" data-rise>
          <a href={person.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn <span aria-hidden="true">↗</span>
          </a>
          <a href={person.github} target="_blank" rel="noopener noreferrer">
            GitHub <span aria-hidden="true">↗</span>
          </a>
          <a href={person.resume} target="_blank" rel="noopener noreferrer">
            Résumé (PDF) <span aria-hidden="true">↗</span>
          </a>
        </div>
        <footer className="foot mono">
          <span>
            {person.place} · {person.timezone}
          </span>
          <span>Made with Next.js, GSAP and Three.js</span>
        </footer>
      </div>
    </section>
  );
}
