"use client";

import { useEffect, useRef } from "react";
import { CODE_LINES } from "@/lib/code-lines";

/**
 * The hero's code field, with "404" lit up in it instead of the name.
 * Your pointer lights the code around it, and a soft band of light sweeps
 * across every few seconds. Still with reduced motion.
 */
export default function NotFoundField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const style = getComputedStyle(document.body);
    const mono = style.getPropertyValue("--font-geist-mono").trim() || "monospace";
    const sans = style.getPropertyValue("--font-geist-sans").trim() || "sans-serif";

    let W = 1;
    let H = 1;
    let dpr = 1;
    let dim = document.createElement("canvas");
    let lit = document.createElement("canvas");
    const scratch = document.createElement("canvas");
    const sx = scratch.getContext("2d")!;
    let px = -9999;
    let py = -9999;
    let gx = -9999;
    let gy = -9999;
    let raf = 0;
    const t0 = performance.now();

    const layer = () => {
      const c = document.createElement("canvas");
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      const x = c.getContext("2d")!;
      x.scale(dpr, dpr);
      return [c, x] as const;
    };

    const build = () => {
      const r = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = scratch.width = Math.round(W * dpr);
      canvas.height = scratch.height = Math.round(H * dpr);

      const small = W < 700;
      const fs = small ? 9 : 11;
      const cw = fs * 0.6;
      const lh = fs * 1.14;

      // "404", fitted to the screen and set in the upper half.
      const [, mx] = layer();
      mx.font = `900 100px ${sans}`;
      const probe = mx.measureText("404");
      const capK = (probe.actualBoundingBoxAscent + probe.actualBoundingBoxDescent) / 100 || 0.72;
      const ascK = probe.actualBoundingBoxAscent / 100 || 0.72;
      const size = Math.min((W * (small ? 0.8 : 0.52)) / (probe.width / 100), (H * 0.42) / capK);
      const capH = size * capK;
      const nw = (probe.width / 100) * size;
      const nx = W / 2 - nw / 2;
      const ny = H * (small ? 0.36 : 0.4) - capH / 2;
      mx.font = `900 ${size}px ${sans}`;
      mx.fillText("404", nx, ny + size * ascK);
      // Read the mask back at its real pixel size. dpr can be fractional
      // (1.5 on phones), so W * dpr is not always a whole number.
      const mW = mx.canvas.width;
      const mH = mx.canvas.height;
      const md = mx.getImageData(0, 0, mW, mH).data;
      const at = (x: number, y: number) =>
        md[((Math.min(mH - 1, Math.floor(y * dpr)) * mW + Math.min(mW - 1, Math.floor(x * dpr))) << 2) + 3];
      const inside = (x: number, y: number) =>
        x >= 0 && y >= 0 && x < W && y < H && at(x, y) > 110;

      let dx: CanvasRenderingContext2D;
      let lx: CanvasRenderingContext2D;
      [dim, dx] = layer();
      [lit, lx] = layer();
      dx.font = lx.font = `400 ${fs}px ${mono}`;
      const nfs = Math.min(fs, capH / 18 / 1.14);
      let li = 0;
      for (let y = 0; y < H; y += lh) {
        let line = CODE_LINES[li++ % CODE_LINES.length];
        while (line.length < 400) line += "  " + CODE_LINES[li++ % CODE_LINES.length].trim();
        let k = 0;
        for (let X = 12; X < W; X += cw, k++) {
          const ch = line[k] ?? " ";
          if (ch === " " || inside(X + cw / 2, y + lh / 2)) continue;
          dx.fillStyle = "rgba(236,233,227,0.075)";
          dx.fillText(ch, X, y + fs * 0.86);
          lx.fillStyle = "rgba(236,233,227,0.6)";
          lx.fillText(ch, X, y + fs * 0.86);
        }
      }
      // The number gets its own finer grid so it reads clearly at any size.
      const ncw = nfs * 0.6;
      const nlh = nfs * 1.14;
      dx.font = lx.font = `700 ${nfs}px ${mono}`;
      dx.fillStyle = lx.fillStyle = "rgba(236,233,227,1)";
      for (let y = ny - nlh; y < ny + capH + nlh; y += nlh) {
        let line = CODE_LINES[li++ % CODE_LINES.length].trim();
        while (line.length < 600) line += " " + CODE_LINES[li++ % CODE_LINES.length].trim();
        let k = 0;
        for (let X = nx - ncw; X < nx + nw + ncw; X += ncw, k++) {
          if (!inside(X + ncw / 2, y + nlh / 2)) continue;
          const ch = line[k] && line[k] !== " " ? line[k] : "#";
          dx.fillText(ch, X, y + nfs * 0.86);
          lx.fillText(ch, X, y + nfs * 0.86);
        }
      }
      // Keep the light off the words so they stay easy to read.
      const cp = canvas.parentElement?.querySelector(".nf-copy")?.getBoundingClientRect();
      if (cp) {
        lx.globalCompositeOperation = "destination-out";
        lx.fillStyle = "rgba(0,0,0,0.9)";
        lx.fillRect(cp.left - r.left - 24, cp.top - r.top - 24, cp.width + 48, cp.height + 48);
        lx.globalCompositeOperation = "source-over";
      }
    };

    const frame = (now: number) => {
      raf = 0;
      const t = (now - t0) / 1000;
      gx += (px - gx) * 0.14;
      gy += (py - gy) * 0.14;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(dim, 0, 0);

      // Light: the pointer's glow plus a slow diagonal band.
      sx.setTransform(1, 0, 0, 1, 0, 0);
      sx.globalCompositeOperation = "source-over";
      sx.clearRect(0, 0, scratch.width, scratch.height);
      sx.scale(dpr, dpr);
      if (gx > -999) {
        const g = sx.createRadialGradient(gx, gy, 0, gx, gy, 190);
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        sx.fillStyle = g;
        sx.fillRect(gx - 190, gy - 190, 380, 380);
      }
      if (!still) {
        const PERIOD = 6;
        const ph = (t % PERIOD) / 2.6;
        if (ph < 1) {
          const e = ph < 0.5 ? 4 * ph * ph * ph : 1 - Math.pow(-2 * ph + 2, 3) / 2;
          const skew = H * 0.32;
          const bx = -skew - 200 + (W + skew + 400) * e;
          sx.save();
          sx.transform(1, 0, -skew / H, 1, skew, 0);
          const g = sx.createLinearGradient(bx - 160, 0, bx + 160, 0);
          g.addColorStop(0, "rgba(0,0,0,0)");
          g.addColorStop(0.5, "rgba(0,0,0,0.85)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          sx.fillStyle = g;
          sx.fillRect(bx - 160, 0, 320, H);
          sx.restore();
        }
      }
      sx.setTransform(1, 0, 0, 1, 0, 0);
      sx.globalCompositeOperation = "source-in";
      sx.drawImage(lit, 0, 0);
      ctx.drawImage(scratch, 0, 0);
      if (!still) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
      if (gx < -999) {
        gx = px;
        gy = py;
      }
      if (still && !raf) raf = requestAnimationFrame(frame);
    };
    const onLeave = () => {
      px = py = gx = gy = -9999;
    };
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        build();
        if (!raf) raf = requestAnimationFrame(frame);
      }, 150);
    };

    let cancelled = false;
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (cancelled) return;
      build();
      raf = requestAnimationFrame(frame);
    });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", onResize);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={ref} className="nf-field" aria-hidden="true" />;
}
