"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { person } from "@/lib/content";
import { lowPower, reducedMotion, scrolling } from "@/lib/motion";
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
  // every movement or click sends a ripple across them. A duck family
  // floats on the water: they swim, paddle away from the pointer, quack and
  // hop when clicked, and can be picked up and dropped onto another wave.
  useEffect(() => {
    const canvas = waves.current;
    const sec = section.current;
    if (!canvas || !sec) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = reducedMotion();
    const lite = lowPower();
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
    let t = 0;
    const t0 = performance.now();
    let prev = t0;
    const ripples: { x: number; y: number; age: number; power: number }[] = [];
    const mono = getComputedStyle(document.body).getPropertyValue("--font-geist-mono").trim() || "monospace";

    const size = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width;
      H = r.height;
      dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    };

    const LINES = 15;
    const gap = () => (H - 50) / (LINES - 1);
    // Height of wave line k at x. Line index may be fractional (a duck
    // moving between lines), so it blends the two neighbours.
    const lineY = (k: number, X: number) => {
      const base = 25 + k * gap();
      const depth = k / (LINES - 1);
      const amp = (5 + depth * 9) * (1 + swell * 1.6);
      let y =
        base +
        amp * (0.62 * Math.sin(X * 0.0062 + t * 0.9 + k * 0.55) + 0.38 * Math.sin(X * 0.0141 - t * 1.35 + k * 1.3)) +
        3 * Math.sin(X * 0.031 + t * 2.1 + k * 2.1) * depth;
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
        const band = d - r.age * 320;
        if (band > -160 && band < 40) y += r.power * 14 * Math.sin(band * 0.06) * Math.exp(-r.age * 1.4) * Math.exp(-(band * band) / 6000);
      }
      return y;
    };
    const waterAt = (kf: number, X: number) => {
      const a = Math.floor(kf);
      const f = kf - a;
      return f < 0.001 ? lineY(a, X) : lineY(a, X) * (1 - f) + lineY(Math.min(LINES - 1, a + 1), X) * f;
    };

    // ---- The duck, drawn once into two sprites (beak shut and open).
    const SPR = 256;
    const sprite = (open: boolean) => {
      const c = document.createElement("canvas");
      c.width = c.height = SPR;
      const g = c.getContext("2d")!;
      g.scale(SPR / 100, SPR / 100);
      g.lineJoin = "round";
      const yellow = "#FFD23F";
      const shade = "#F2B21C";
      const edge = "#C98A0E";
      // tail
      g.fillStyle = yellow;
      g.strokeStyle = edge;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(20, 66);
      g.quadraticCurveTo(6, 52, 12, 44);
      g.quadraticCurveTo(22, 52, 30, 56);
      g.closePath();
      g.fill();
      g.stroke();
      // body
      g.beginPath();
      g.ellipse(46, 68, 33, 19, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      // head
      g.beginPath();
      g.arc(68, 40, 17, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      // neck join (hides the outline where head meets body)
      g.beginPath();
      g.ellipse(60, 55, 11, 9, -0.5, 0, Math.PI * 2);
      g.fill();
      // wing
      g.fillStyle = shade;
      g.beginPath();
      g.ellipse(42, 66, 16, 9.5, -0.25, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = edge;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(32, 64);
      g.quadraticCurveTo(42, 70, 54, 62);
      g.stroke();
      // beak
      g.fillStyle = "#FF8A2A";
      g.strokeStyle = "#C85E12";
      g.lineWidth = 1.3;
      if (open) {
        g.beginPath();
        g.moveTo(82, 37);
        g.quadraticCurveTo(96, 30, 99, 34);
        g.quadraticCurveTo(94, 40, 83, 42);
        g.closePath();
        g.fill();
        g.stroke();
        g.beginPath();
        g.moveTo(83, 44);
        g.quadraticCurveTo(95, 48, 96, 52);
        g.quadraticCurveTo(88, 52, 82, 48);
        g.closePath();
        g.fill();
        g.stroke();
      } else {
        g.beginPath();
        g.moveTo(82, 38);
        g.quadraticCurveTo(99, 38, 98, 44);
        g.quadraticCurveTo(96, 49, 82, 47);
        g.closePath();
        g.fill();
        g.stroke();
      }
      // cheek, eye, shine
      g.fillStyle = "rgba(255,120,120,0.45)";
      g.beginPath();
      g.arc(74, 48, 4.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#151517";
      g.beginPath();
      g.arc(73, 36, open ? 3.6 : 3.2, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#FFFFFF";
      g.beginPath();
      g.arc(74.2, 34.8, 1.2, 0, Math.PI * 2);
      g.fill();
      // a light on the head and back
      g.strokeStyle = "rgba(255,255,255,0.7)";
      g.lineWidth = 2;
      g.lineCap = "round";
      g.beginPath();
      g.arc(68, 40, 12, -2.4, -1.7);
      g.stroke();
      g.beginPath();
      g.moveTo(24, 60);
      g.quadraticCurveTo(30, 54, 40, 52);
      g.stroke();
      return c;
    };
    const DUCK = sprite(false);
    const QUACK = sprite(true);

    type Duck = {
      k: number; // line it floats on
      kf: number; // eased line position
      x: number;
      dir: number;
      face: number; // eased facing, -1..1
      size: number;
      speed: number;
      lead: number; // index of the duck it follows, or -1
      z: number; // hop height
      vz: number;
      spin: number;
      quack: number;
      flee: number;
      drag: boolean;
      dragX: number;
      dragY: number;
    };
    const mk = (k: number, x: number, size: number, speed: number, lead = -1): Duck => ({ k, kf: k, x, dir: 1, face: 1, size, speed, lead, z: 0, vz: 0, spin: 0, quack: 0, flee: 0, drag: false, dragX: 0, dragY: 0 });
    const ducks: Duck[] = [];
    const place = () => {
      ducks.length = 0;
      const s = W < 700 ? 0.75 : 1;
      ducks.push(mk(8, W * 0.32, 76 * s, 26));
      ducks.push(mk(8, W * 0.32 - 70 * s, 42 * s, 26, 0));
      ducks.push(mk(8, W * 0.32 - 116 * s, 39 * s, 26, 1));
      ducks.push(mk(8, W * 0.32 - 158 * s, 36 * s, 26, 2));
      ducks.push(mk(4, W * 0.74, 54 * s, 18));
      ducks[4].dir = -1;
      ducks[4].face = -1;
    };

    const duckCentre = (d: Duck) => {
      if (d.drag) return [d.dragX, d.dragY - d.size * 0.3] as const;
      return [d.x, waterAt(d.kf, d.x) - d.z - d.size * 0.32] as const;
    };
    const hitDuck = (x: number, y: number) => {
      for (let i = ducks.length - 1; i >= 0; i--) {
        const [cx, cy] = duckCentre(ducks[i]);
        if (Math.hypot(x - cx, y - cy) < ducks[i].size * 0.55) return i;
      }
      return -1;
    };

    const stepDucks = (dt: number) => {
      for (let i = 0; i < ducks.length; i++) {
        const d = ducks[i];
        if (d.drag) continue;
        if (d.lead >= 0) {
          // Ducklings follow the duck in front, on its line.
          const L = ducks[d.lead];
          if (!L.drag) d.k = L.k;
          const spacing = (L.size + d.size) * 0.52;
          const target = L.x - L.dir * spacing;
          const dx = target - d.x;
          d.x += dx * (1 - Math.pow(0.18, dt));
          if (Math.abs(dx) > 1) d.dir = Math.sign(dx);
        } else {
          // Paddle away from a pointer that comes too close.
          const [cx, cy] = duckCentre(d);
          const dist = Math.hypot(mx - cx, my - cy);
          if (dist < 110 && near > 0.5) {
            d.dir = Math.sign(cx - mx) || d.dir;
            d.flee = 1;
          }
          d.flee = Math.max(0, d.flee - dt * 0.8);
          d.x += d.dir * d.speed * (1 + d.flee * 3.5) * dt;
          const m = d.size * 0.7;
          if (d.x > W - m) {
            d.x = W - m;
            d.dir = -1;
          }
          if (d.x < m) {
            d.x = m;
            d.dir = 1;
          }
          if (Math.random() < dt * 0.04) d.dir *= -1;
        }
        d.face += (d.dir - d.face) * (1 - Math.pow(0.002, dt));
        d.kf += (d.k - d.kf) * (1 - Math.pow(0.02, dt));
        // Hop physics.
        if (d.z > 0 || d.vz > 0) {
          d.vz -= 900 * dt;
          d.z += d.vz * dt;
          if (d.z <= 0) {
            d.z = 0;
            d.vz = 0;
            ripples.push({ x: d.x, y: waterAt(d.kf, d.x), age: 0, power: 0.6 });
          }
        }
        d.spin = Math.max(0, d.spin - dt * 2.2);
        d.quack = Math.max(0, d.quack - dt);
      }
    };

    const drawDuck = (d: Duck) => {
      const water = d.drag ? d.dragY : waterAt(d.kf, d.x);
      const x = d.drag ? d.dragX : d.x;
      const slope = d.drag ? 0 : (waterAt(d.kf, x + 6) - waterAt(d.kf, x - 6)) / 12;
      const tilt = Math.atan(slope) * 0.9 + (d.drag ? Math.sin(t * 9) * 0.12 : 0);
      const S = d.size;
      // A small V wake behind a swimming duck.
      if (!d.drag && d.z === 0) {
        // Little rings spread from the duck as it paddles.
        ctx.strokeStyle = "#F5F2EC";
        ctx.lineWidth = 1;
        for (let w = 0; w < 2; w++) {
          const ph = (t * 0.9 + w * 0.5 + d.size * 0.01) % 1;
          ctx.globalAlpha = (1 - ph) * 0.5;
          ctx.beginPath();
          ctx.ellipse(x - d.face * S * 0.1, water + 1, S * (0.45 + ph * 0.5), S * (0.06 + ph * 0.07), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      ctx.save();
      ctx.translate(x, water - d.z);
      ctx.rotate(tilt + (d.spin > 0 ? (1 - d.spin) * Math.PI * 2 * Math.sign(d.face || 1) : 0));
      // Sit in the water: everything below the waterline is hidden.
      if (!d.drag && d.z < 2) {
        ctx.beginPath();
        ctx.rect(-S, -S * 1.2, S * 2, S * 1.2 + 2);
        ctx.clip();
      }
      const sx = Math.max(0.15, Math.abs(d.face)) * Math.sign(d.face || 1);
      ctx.scale(sx, 1);
      // The sprite's waterline sits at 82 of 100.
      ctx.drawImage(d.quack > 0.55 ? QUACK : DUCK, -S * 0.5, -S * 0.82, S, S);
      ctx.restore();
      if (d.quack > 0) {
        const a = Math.min(1, d.quack * 2.5);
        const bx = x + d.face * S * 0.35;
        const by = water - d.z - S * 1.05 - (1 - d.quack) * 10;
        ctx.globalAlpha = a;
        ctx.font = `500 11px ${mono}`;
        const label = "Quack!";
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = "#F5F2EC";
        ctx.beginPath();
        ctx.roundRect(bx - tw / 2 - 8, by - 13, tw + 16, 20, 10);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(bx - 3, by + 6);
        ctx.lineTo(bx - d.face * 2, by + 12);
        ctx.lineTo(bx + 4, by + 6);
        ctx.fill();
        ctx.fillStyle = "#0D0D10";
        ctx.textAlign = "center";
        ctx.fillText(label, bx, by + 1);
        ctx.textAlign = "start";
        ctx.globalAlpha = 1;
      }
    };

    const draw = (now: number) => {
      raf = 0;
      if (lite && !still && scrolling()) {
        prev = now;
        if (visible) raf = requestAnimationFrame(draw);
        return;
      }
      t = still ? 0 : (now - t0) / 1000;
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      near += (nearTarget - near) * (1 - Math.pow(0.01, dt));
      const v = Math.min(1, Math.abs(getLenis()?.velocity ?? 0) / 40);
      swell += (v - swell) * (1 - Math.pow(0.05, dt));
      for (const r of ripples) r.age += dt;
      while (ripples.length && ripples[0].age > 3) ripples.shift();
      if (!still) stepDucks(dt);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = "#F5F2EC";
      const step = W < 700 ? 8 : 6;
      for (let k = 0; k < LINES; k++) {
        const depth = k / (LINES - 1);
        ctx.globalAlpha = 0.35 + depth * 0.55;
        ctx.lineWidth = 0.9 + depth * 0.7;
        ctx.beginPath();
        for (let X = -step; X <= W + step; X += step) {
          const y = lineY(k, X);
          if (X === -step) ctx.moveTo(X, y);
          else ctx.lineTo(X, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Back ducks first, the one being carried last.
      const order = ducks.slice().sort((a, b) => (a.drag ? 99 : a.kf) - (b.drag ? 99 : b.kf));
      for (const d of order) drawDuck(d);
      if (visible && !still) raf = requestAnimationFrame(draw);
    };

    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    let held = -1;
    let downX = 0;
    let downY = 0;
    let moved = 0;
    const onMove = (e: PointerEvent) => {
      const [x, y] = local(e);
      const speed = Math.hypot(x - mx, y - my);
      mx = x;
      my = y;
      nearTarget = y > -60 && y < H + 60 ? 1 : 0;
      const now = performance.now();
      if (held >= 0) {
        const d = ducks[held];
        moved = Math.max(moved, Math.hypot(x - downX, y - downY));
        if (moved > 5) d.drag = true;
        d.dragX = x;
        d.dragY = y + d.size * 0.3;
        if (Math.abs(speed) > 0.5) d.dir = x > d.x ? 1 : -1;
        d.x = x;
      } else {
        const over = hitDuck(x, y) >= 0;
        if (over) sec.dataset.cursor = "Drag me · click to quack";
        else delete sec.dataset.cursor;
        sec.style.cursor = over ? "grab" : "";
      }
      if (held < 0 && nearTarget && speed > 18 && now - lastRipple > 140) {
        ripples.push({ x, y, age: 0, power: Math.min(1, speed / 90) });
        lastRipple = now;
        if (ripples.length > 12) ripples.shift();
      }
      if (still) draw(now);
    };
    const onDown = (e: PointerEvent) => {
      const [x, y] = local(e);
      if (y < -60 || y > H + 60) return;
      const i = still ? -1 : hitDuck(x, y);
      if (i >= 0) {
        e.preventDefault();
        held = i;
        downX = x;
        downY = y;
        moved = 0;
        sec.setPointerCapture?.(e.pointerId);
        sec.style.cursor = "grabbing";
        return;
      }
      ripples.push({ x, y, age: 0, power: 1.6 });
    };
    const onUp = (e: PointerEvent) => {
      if (held < 0) return;
      const d = ducks[held];
      const [x, y] = local(e);
      if (d.drag) {
        // Drop it on the nearest wave line, with a splash.
        const k = Math.max(1, Math.min(LINES - 1, Math.round((y - 25) / gap())));
        d.drag = false;
        d.x = Math.max(d.size, Math.min(W - d.size, x));
        d.k = k;
        d.kf = k;
        d.z = Math.max(0, lineY(k, d.x) - y);
        d.vz = 0;
        ripples.push({ x: d.x, y: lineY(k, d.x), age: 0, power: 1.4 });
      } else {
        // A click: quack, hop and spin.
        d.quack = 1;
        d.vz = 280;
        d.z = Math.max(d.z, 0.5);
        d.spin = 1;
        ripples.push({ x: d.x, y: waterAt(d.kf, d.x), age: 0, power: 1 });
      }
      held = -1;
      sec.style.cursor = "";
      sec.releasePointerCapture?.(e.pointerId);
    };
    const onLeave = () => {
      nearTarget = 0;
    };
    size();
    place();
    draw(performance.now());
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(canvas);
    let lastW = W;
    const ro = new ResizeObserver(() => {
      size();
      if (Math.abs(W - lastW) > 40) place();
      lastW = W;
      draw(performance.now());
    });
    ro.observe(canvas);
    sec.addEventListener("pointermove", onMove, { passive: true });
    sec.addEventListener("pointerdown", onDown);
    sec.addEventListener("pointerup", onUp);
    sec.addEventListener("pointercancel", onUp);
    sec.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      sec.removeEventListener("pointermove", onMove);
      sec.removeEventListener("pointerdown", onDown);
      sec.removeEventListener("pointerup", onUp);
      sec.removeEventListener("pointercancel", onUp);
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
