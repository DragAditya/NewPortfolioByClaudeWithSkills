"use client";

import { useEffect, useRef } from "react";
import { CODE_LINES } from "@/lib/code-lines";
import { person } from "@/lib/content";
import { reducedMotion } from "@/lib/motion";

/**
 * The hero background is real source code from Aditya's projects, set as a
 * dim grid. "ADITYA" is lit out of it. The cursor leaves a blue trail that
 * wakes the code up, and a click sends a ripple.
 *
 * Performance: all glyphs are drawn once into three bitmaps (dim, lit, blue).
 * Each frame only composites them through soft masks, so the cost per frame
 * is a handful of drawImage calls, not thousands of fillText calls.
 */
export default function Hero() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = reducedMotion();

    let W = 0;
    let H = 0;
    let dpr = 1;
    let dim: HTMLCanvasElement;
    let lit: HTMLCanvasElement;
    let blue: HTMLCanvasElement;
    const scratch = document.createElement("canvas");
    // The slow glows change so little per frame that they are redrawn into
    // this cached base only every few frames; each frame just copies it.
    const base = document.createElement("canvas");
    const bctx = base.getContext("2d")!;
    let frameNo = 0;
    const sctx = scratch.getContext("2d")!;
    const style = getComputedStyle(document.body);
    const mono = style.getPropertyValue("--font-geist-mono").trim() || "monospace";
    const sans = style.getPropertyValue("--font-geist-sans").trim() || "sans-serif";

    const layer = () => {
      const c = document.createElement("canvas");
      c.width = W * dpr;
      c.height = H * dpr;
      const x = c.getContext("2d")!;
      x.scale(dpr, dpr);
      return [c, x] as const;
    };

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      scratch.width = W * dpr;
      scratch.height = H * dpr;
      base.width = W * dpr;
      base.height = H * dpr;
      frameNo = 0;

      // Mask for the name.
      const [m, mx] = layer();
      const size = W < 700 ? W * 0.245 : Math.min(W * 0.205, H * 0.42);
      mx.font = `900 ${size}px ${sans}`;
      mx.textAlign = "center";
      mx.textBaseline = "middle";
      mx.fillText("ADITYA", W / 2 - (W < 700 ? 0 : 10), H * 0.44);
      const md = mx.getImageData(0, 0, W * dpr, H * dpr).data;
      const inName = (px: number, py: number) => md[((Math.floor(py * dpr) * W * dpr + Math.floor(px * dpr)) << 2) + 3] > 110;
      void m;

      let dx: CanvasRenderingContext2D;
      let lx: CanvasRenderingContext2D;
      let bx: CanvasRenderingContext2D;
      [dim, dx] = layer();
      [lit, lx] = layer();
      [blue, bx] = layer();

      const small = W < 700;
      const fs = small ? 9 : 11;
      const cw = fs * 0.6;
      const lh = fs * 1.14;
      const x0 = small ? 22 : 34;
      const y0 = small ? 110 : 150;
      let li = 0;
      let row = 0;
      for (let y = y0; y < H; y += lh, row++) {
        let line = CODE_LINES[li++ % CODE_LINES.length];
        while (line.length < 400) line += "  " + CODE_LINES[li++ % CODE_LINES.length].trim();
        if (!small) {
          dx.font = `400 ${fs - 1}px ${mono}`;
          dx.fillStyle = "rgba(236,233,227,0.10)";
          dx.fillText(String(row + 1).padStart(3, " "), 6, y + fs * 0.86);
        }
        let k = 0;
        for (let X = x0; X < W; X += cw, k++) {
          let ch = line[k] ?? " ";
          const cx = X + cw / 2;
          const cy = y + lh / 2;
          const nm = inName(cx, cy);
          if (nm && ch === " ") ch = "#";
          if (ch === " ") continue;
          const weight = nm ? 700 : 400;
          dx.font = lx.font = bx.font = `${weight} ${fs}px ${mono}`;
          dx.fillStyle = nm ? "rgba(236,233,227,1)" : "rgba(236,233,227,0.075)";
          dx.fillText(ch, X, y + fs * 0.86);
          lx.fillStyle = nm ? "rgba(236,233,227,1)" : "rgba(236,233,227,0.62)";
          lx.fillText(ch, X, y + fs * 0.86);
          bx.fillStyle = "rgb(110,134,255)";
          bx.fillText(ch, X, y + fs * 0.86);
        }
      }
      // Keep the copy areas calm so the text over them stays readable.
      for (const [c, x] of [[lit, lx], [blue, bx]] as const) {
        void c;
        x.globalCompositeOperation = "destination-out";
        x.fillStyle = "rgba(0,0,0,0.85)";
        x.fillRect(0, H - (small ? 230 : 200), Math.min(W, 720), small ? 230 : 200);
        x.globalCompositeOperation = "source-over";
      }
    };

    // Pointer state.
    const trail: { x: number; y: number; life: number }[] = [];
    const ripples: { x: number; y: number; t: number }[] = [];
    let px = -9999;
    let py = -9999;
    let lastMove = 0;

    // Light a layer through a soft mask, but only inside the rectangle that
    // can change, so each frame touches as few pixels as possible.
    const mask = (layerCanvas: HTMLCanvasElement, rect: [number, number, number, number], draw: (x: CanvasRenderingContext2D) => void, target: CanvasRenderingContext2D = ctx) => {
      const x0 = Math.max(0, Math.floor(rect[0] * dpr));
      const y0 = Math.max(0, Math.floor(rect[1] * dpr));
      const x1 = Math.min(scratch.width, Math.ceil((rect[0] + rect[2]) * dpr));
      const y1 = Math.min(scratch.height, Math.ceil((rect[1] + rect[3]) * dpr));
      const w = x1 - x0;
      const h = y1 - y0;
      if (w <= 0 || h <= 0) return;
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.globalCompositeOperation = "source-over";
      sctx.clearRect(x0, y0, w, h);
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(sctx);
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.globalCompositeOperation = "source-in";
      sctx.drawImage(layerCanvas, x0, y0, w, h, x0, y0, w, h);
      target.drawImage(scratch, x0, y0, w, h, x0, y0, w, h);
    };

    const blob = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, a: number) => {
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(cx - r, cy - r, r * 2, r * 2);
    };

    let raf = 0;
    let visible = true;
    let t0 = performance.now();
    let prev = t0;

    const frame = (now: number) => {
      raf = 0;
      const t = (now - t0) / 1000;
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      if (frameNo++ % 4 === 0) {
        // Slow drifting light over the code.
        const glows = [
          [W * 0.16 + Math.sin(t * 0.21) * W * 0.06, H * 0.8 + Math.cos(t * 0.17) * 40, W * 0.2],
          [W * 0.86 + Math.cos(t * 0.15) * W * 0.05, H * 0.2 + Math.sin(t * 0.19) * 50, W * 0.22],
          [W * 0.52 + Math.sin(t * 0.11) * W * 0.12, H * 0.95, W * 0.15],
        ];
        bctx.setTransform(1, 0, 0, 1, 0, 0);
        bctx.clearRect(0, 0, base.width, base.height);
        bctx.drawImage(dim, 0, 0);
        for (const [gx, gy, gr] of glows) mask(lit, [gx - gr, gy - gr, gr * 2, gr * 2], (x) => blob(x, gx, gy, gr, 0.32), bctx);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "copy";
      ctx.drawImage(base, 0, 0);
      ctx.globalCompositeOperation = "source-over";

      // Cursor trail and ripples, in blue.
      for (const p of trail) p.life -= dt * 1.3;
      while (trail.length && trail[0].life <= 0) trail.shift();
      for (const r of ripples) r.t += dt;
      while (ripples.length && ripples[0].t > 1.4) ripples.shift();
      if (trail.length) {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const p of trail) {
          minX = Math.min(minX, p.x);
          minY = Math.min(minY, p.y);
          maxX = Math.max(maxX, p.x);
          maxY = Math.max(maxY, p.y);
        }
        const pad = 64;
        mask(blue, [minX - pad, minY - pad, maxX - minX + pad * 2, maxY - minY + pad * 2], (x) => {
          for (const p of trail) blob(x, p.x, p.y, 16 + 46 * p.life, Math.min(1, p.life * 1.4));
        });
      }
      if (ripples.length) {
        mask(blue, [0, 0, W, H], (x) => {
          for (const r of ripples) {
            const rad = r.t * Math.max(W, H) * 0.5;
            x.lineWidth = 16;
            x.strokeStyle = `rgba(255,255,255,${Math.max(0, 1 - r.t / 1.4)})`;
            x.beginPath();
            x.arc(r.x, r.y, rad, 0, Math.PI * 2);
            x.stroke();
          }
        });
      }
      if (visible && !still) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (y < 0 || y > r.height) return;
      const now = performance.now();
      const dist = Math.hypot(x - px, y - py);
      if (dist > 6 || now - lastMove > 40) {
        trail.push({ x, y, life: 1 });
        if (trail.length > 48) trail.shift();
        px = x;
        py = y;
        lastMove = now;
      }
      if (still) frame(now);
    };
    const onDown = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      ripples.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: 0 });
      if (still) frame(performance.now());
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        build();
        frame(performance.now());
      }, 150);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && document.visibilityState === "visible";
      if (visible) start();
    });
    const onVis = () => {
      visible = document.visibilityState === "visible";
      if (visible) start();
    };

    let cancelled = false;
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (cancelled) return;
      build();
      t0 = performance.now();
      frame(t0);
      io.observe(canvas);
      const section = canvas.parentElement!;
      section.addEventListener("pointermove", onMove, { passive: true });
      section.addEventListener("pointerdown", onDown);
      window.addEventListener("resize", onResize);
      document.addEventListener("visibilitychange", onVis);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      const section = canvas.parentElement;
      section?.removeEventListener("pointermove", onMove);
      section?.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <section className="hero" id="intro" data-cursor="Click for a ripple">
      <canvas ref={ref} aria-hidden="true" />
      <p className="src mono">
        <span className="dotmark" aria-hidden="true" />
        Background: real source code from my own projects
      </p>
      <h1>
        <span className="who mono">
          <span className="dotmark" aria-hidden="true" />
          {person.name} · {person.status}
        </span>
        I build desktop apps, real-time tools and full-stack products, <span className="muted">and I ship them.</span>
      </h1>
      <p className="hint mono" aria-hidden="true">
        Move to light it up · click to ripple
        <br />
        Scroll ↓
      </p>
    </section>
  );
}
