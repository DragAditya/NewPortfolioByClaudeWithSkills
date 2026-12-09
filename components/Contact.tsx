"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { person } from "@/lib/content";
import { reducedMotion } from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger);

export default function Contact() {
  const section = useRef<HTMLElement>(null);
  const flood = useRef<HTMLDivElement>(null);
  const waves = useRef<HTMLCanvasElement>(null);

  // The blue dot grows until it fills the page.
  useEffect(() => {
    const sec = section.current;
    const dot = flood.current;
    if (!sec || !dot || reducedMotion()) return;
    sec.classList.add("flooding");
    const scaleTo = () => {
      const r = sec.getBoundingClientRect();
      return (Math.hypot(r.width, r.height) * 2.2) / 14;
    };
    const tween = gsap.fromTo(
      dot,
      { scale: 1 },
      {
        scale: scaleTo,
        ease: "power2.in",
        scrollTrigger: { trigger: sec, start: "top 85%", end: "top 10%", scrub: 0.5, invalidateOnRefresh: true },
      },
    );
    const inner = sec.querySelector(".inner");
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

  // Water lines you can push with the pointer.
  useEffect(() => {
    const canvas = waves.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = reducedMotion();
    let W = 0;
    let H = 0;
    let dpr = 1;
    let mx = -9999;
    let my = 125;
    let amp = 0;
    let ampTarget = 0;
    let t = 0;
    let raf = 0;
    let visible = false;

    const size = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width;
      H = r.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    };
    const draw = () => {
      raf = 0;
      t += 0.016;
      amp += (ampTarget - amp) * 0.08;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = "#F5F2EC";
      ctx.lineWidth = 1.25;
      const lines = 17;
      const gap = (H - 40) / lines;
      for (let k = 0; k < lines; k++) {
        const base = 26 + k * gap;
        ctx.globalAlpha = 0.9 - k * 0.035;
        ctx.beginPath();
        for (let X = 0; X <= W; X += 4) {
          const d = X - mx;
          const dy = base - my;
          const env = Math.exp(-(d * d) / 36000 - (dy * dy) / 9000) * amp;
          const idle = still ? 0 : Math.sin(X / 140 + t * 0.8 + k * 0.4) * 1.6;
          const y = base + env * (30 * Math.sin(d / 34 - k * 0.55 - t * 4) + 16) + idle;
          if (X === 0) ctx.moveTo(X, y);
          else ctx.lineTo(X, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (visible && !still) raf = requestAnimationFrame(draw);
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      ampTarget = my > -40 && my < H + 40 ? 1 : 0;
      if (still) draw();
    };
    const onLeave = () => {
      ampTarget = 0;
    };
    size();
    draw();
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      size();
      draw();
    });
    ro.observe(canvas);
    const sec = section.current!;
    sec.addEventListener("pointermove", onMove, { passive: true });
    sec.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      sec.removeEventListener("pointermove", onMove);
      sec.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <section className="contact" id="contact" ref={section} aria-labelledby="contact-title">
      <div className="flood" ref={flood} aria-hidden="true" />
      <canvas ref={waves} aria-hidden="true" data-cursor="Make a wave" />
      <div className="inner">
        <p className="kick mono">{person.status}</p>
        <h2 id="contact-title">
          Got a role
          <br />
          that fits?
        </h2>
        <a className="mail" href={`mailto:${person.email}`} data-cursor="Write to me">
          {person.email}
        </a>
        <div className="clinks">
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
