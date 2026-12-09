"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CODE_LINES } from "@/lib/code-lines";
import { person } from "@/lib/content";
import { finePointer, lowPower, reducedMotion, scrolling } from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger);

/**
 * The hero background is real source code from Aditya's projects, set as a
 * dim grid. "ADITYA" is lit out of it. The cursor leaves a blue trail that
 * wakes the code up, and a click sends a ripple.
 *
 * Performance: all glyphs are drawn once into three bitmaps (dim, lit, blue).
 * Each frame only composites them through soft masks, so the cost per frame
 * is a handful of drawImage calls, not thousands of fillText calls.
 */
/** Splits a sentence into words that can each slide up out of a mask. */
function Words({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i}>
          <span className={`w ${className ?? ""}`}>
            <span>{w}</span>
          </span>{" "}
        </span>
      ))}
    </>
  );
}

/** Local time where Aditya is, ticking. Rendered after mount only. */
function Clock() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
    const tick = () => setNow(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return <>{now ? `Jalgaon ${now} IST` : "Jalgaon, India"}</>;
}

/** Characters settle into the real text from left to right. */
function scramble(el: HTMLElement, delay: number) {
  const final = el.textContent ?? "";
  const glyphs = "#$%&*+<>/=_01{}[];";
  const dur = 1100;
  let start = 0;
  let raf = 0;
  const tick = (now: number) => {
    if (!start) start = now;
    const p = Math.min(1, (now - start) / dur);
    const settled = Math.floor(final.length * p);
    let out = final.slice(0, settled);
    for (let i = settled; i < final.length; i++) out += final[i] === " " ? " " : glyphs[(Math.random() * glyphs.length) | 0];
    el.textContent = out;
    if (p < 1) raf = requestAnimationFrame(tick);
  };
  const id = window.setTimeout(() => (raf = requestAnimationFrame(tick)), delay);
  return () => {
    window.clearTimeout(id);
    cancelAnimationFrame(raf);
    el.textContent = final;
  };
}

export default function Hero() {
  const ref = useRef<HTMLCanvasElement>(null);
  const sec = useRef<HTMLElement>(null);

  // The words rise in after the scan, the page gets depth as you scroll away,
  // and the code layer shifts a little against the pointer.
  useEffect(() => {
    const el = sec.current;
    const canvas = ref.current;
    if (!el || !canvas || reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.set(el.querySelectorAll(".w > span, [data-hero-in]"), { yPercent: 110 });
      const tl = gsap.timeline({ delay: 0.75, defaults: { ease: "power4.out" } });
      tl.to(el.querySelectorAll("[data-hero-in]"), { yPercent: 0, duration: 1, stagger: 0.08 })
        .to(el.querySelectorAll(".w > span"), { yPercent: 0, duration: 1.1, stagger: 0.035 }, 0.1);

      gsap.to(canvas, {
        yPercent: 22,
        opacity: 0.25,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true },
      });
      gsap.to(el.querySelector("h1"), {
        y: -120,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true },
      });
    }, el);

    const scr = el.querySelector<HTMLElement>(".scr");
    const unscramble = scr ? scramble(scr, 950) : () => {};

    let off = () => {};
    if (finePointer()) {
      // The headline leans a little toward the pointer.
      const h1 = el.querySelector<HTMLElement>("h1")!;
      gsap.set(h1, { transformPerspective: 900, transformOrigin: "0% 100%" });
      const rx = gsap.quickTo(h1, "rotationX", { duration: 1.2, ease: "power3.out" });
      const ry = gsap.quickTo(h1, "rotationY", { duration: 1.2, ease: "power3.out" });
      const wrap = el.querySelector<HTMLElement>(".code")!;
      const qx = gsap.quickTo(wrap, "x", { duration: 1.4, ease: "power3.out" });
      const qy = gsap.quickTo(wrap, "y", { duration: 1.4, ease: "power3.out" });
      const move = (e: PointerEvent) => {
        qx((e.clientX / window.innerWidth - 0.5) * -18);
        qy((e.clientY / window.innerHeight - 0.5) * -12);
        rx((e.clientY / window.innerHeight - 0.5) * -5);
        ry((e.clientX / window.innerWidth - 0.5) * 7);
      };
      el.addEventListener("pointermove", move, { passive: true });
      off = () => el.removeEventListener("pointermove", move);
    }
    return () => {
      off();
      unscramble();
      ctx.revert();
    };
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = reducedMotion();

    let W = 0;
    let H = 0;
    let dpr = 1;
    let tick = 0;
    let swipeMs = 0;
    let swipeN = 0;
    let holdOnScroll = false;
    // The headline words share the sweep: each word knows its offset in the
    // hero, and --b moves the light band across all of them at once.
    const heroEl = canvas.closest("section")!;
    const h1 = heroEl.querySelector<HTMLElement>("h1")!;
    const words = Array.from(heroEl.querySelectorAll<HTMLElement>("h1 .w > span"));
    const measureWords = () => {
      const hr = heroEl.getBoundingClientRect();
      h1.style.setProperty("--hw", `${hr.width}px`);
      for (const w of words) w.style.setProperty("--ox", `${w.getBoundingClientRect().left - hr.left}px`);
    };
    const lite = lowPower();
    let dim: HTMLCanvasElement;
    let lit: HTMLCanvasElement;
    let blue: HTMLCanvasElement;
    // The name sits on its own layer while the page loads, so it can light up
    // last; once it has, it is baked into the dim layer like everything else.
    let nameL: HTMLCanvasElement;
    let nameBaked = false;
    const bakeName = () => {
      const d = dim.getContext("2d")!;
      d.save();
      d.setTransform(1, 0, 0, 1, 0, 0);
      d.drawImage(nameL, 0, 0);
      d.restore();
      nameBaked = true;
    };
    const scratch = document.createElement("canvas");
    // The slow glows change so little per frame that they are redrawn into
    // this cached base only every few frames; each frame just copies it.
    const base = document.createElement("canvas");
    const bctx = base.getContext("2d")!;
    let frameNo = 0;
    // Grid metrics and the name's box, set in build().
    let fs = 11;
    let cw = 6.6;
    let lh = 12.5;
    let gx0 = 34;
    let gy0 = 150;
    let nameBox: [number, number, number, number] = [0, 0, 0, 0];
    const sctx = scratch.getContext("2d")!;
    const style = getComputedStyle(document.body);
    const mono = style.getPropertyValue("--font-geist-mono").trim() || "monospace";
    const sans = style.getPropertyValue("--font-geist-sans").trim() || "sans-serif";

    const layer = () => {
      const c = document.createElement("canvas");
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      const x = c.getContext("2d")!;
      x.scale(dpr, dpr);
      return [c, x] as const;
    };

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2);
      canvas.width = scratch.width = base.width = Math.round(W * dpr);
      canvas.height = scratch.height = base.height = Math.round(H * dpr);
      frameNo = 0;

      const small = W < 700;
      fs = small ? 9 : 11;
      cw = fs * 0.6;
      lh = fs * 1.14;
      const x0 = small ? 22 : 34;
      const y0 = small ? 110 : 150;
      gx0 = x0;
      gy0 = y0;

      // Fit the name into the room between the nav and the headline, at any
      // screen size: as wide as the screen allows, never taller than the gap.
      const cr = canvas.getBoundingClientRect();
      const copyTop = Math.min(H - 40, h1.getBoundingClientRect().top - cr.top);
      const top = 24 + Math.min(small ? 84 : 104, H * 0.14);
      const bottom = Math.max(top + 60, copyTop - (small ? 28 : 44));
      const avail = bottom - top;
      const [m, mx] = layer();
      mx.font = `900 100px ${sans}`;
      const probe = mx.measureText("ADITYA");
      const capK = (probe.actualBoundingBoxAscent + probe.actualBoundingBoxDescent) / 100 || 0.72;
      const ascK = probe.actualBoundingBoxAscent / 100 || 0.72;
      const wK = probe.width / 100;
      // The canvas bleeds 24px past the hero on every side for the parallax,
      // so fit the name to the part you can actually see.
      const seen = W - 48;
      const size = Math.min((seen * (small ? 0.88 : 0.8)) / wK, (avail * 0.82) / capK);
      const capH = size * capK;
      const nw = size * wK;
      const cy = top + avail / 2;
      const nx = W / 2 - nw / 2 - (small ? 0 : 10);
      mx.font = `900 ${size}px ${sans}`;
      mx.textAlign = "left";
      mx.textBaseline = "alphabetic";
      mx.fillText("ADITYA", nx, cy - capH / 2 + size * ascK);
      // Read the mask back at its real pixel size. dpr can be fractional
      // (1.5 on phones), so W * dpr is not always a whole number.
      const mW = mx.canvas.width;
      const mH = mx.canvas.height;
      const md = mx.getImageData(0, 0, mW, mH).data;
      const at = (x: number, y: number) =>
        md[((Math.min(mH - 1, Math.floor(y * dpr)) * mW + Math.min(mW - 1, Math.floor(x * dpr))) << 2) + 3];
      const inName = (px: number, py: number) =>
        px >= 0 && py >= 0 && px < W && py < H && at(px, py) > 110;
      void m;
      nameBox = [nx, cy - capH / 2, nw, capH];

      let dx: CanvasRenderingContext2D;
      let lx: CanvasRenderingContext2D;
      let bx: CanvasRenderingContext2D;
      [dim, dx] = layer();
      [lit, lx] = layer();
      [blue, bx] = layer();
      let nx2: CanvasRenderingContext2D;
      [nameL, nx2] = layer();

      // The name needs about 18 rows of code to read as letters. When the
      // page grid is too coarse for that (phones, tablets), the name gets its
      // own finer grid of code and the page grid leaves a hole for it.
      const ROWS = 18;
      const nfs = Math.min(fs, capH / ROWS / 1.14);
      const fine = nfs < fs - 0.5;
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
          const cy2 = y + lh / 2;
          const nm = inName(cx, cy2);
          if (nm && fine) continue;
          if (nm && ch === " ") ch = "#";
          if (ch === " ") continue;
          const weight = nm ? 700 : 400;
          dx.font = lx.font = bx.font = `${weight} ${fs}px ${mono}`;
          if (nm) {
            nx2.font = dx.font;
            nx2.fillStyle = "rgba(236,233,227,1)";
            nx2.fillText(ch, X, y + fs * 0.86);
            // Underneath, the same code at page brightness, so the name
            // doesn't show as a gap before it lights up.
            dx.fillStyle = "rgba(236,233,227,0.075)";
            dx.fillText(ch, X, y + fs * 0.86);
          } else {
            dx.fillStyle = "rgba(236,233,227,0.075)";
            dx.fillText(ch, X, y + fs * 0.86);
          }
          lx.fillStyle = nm ? "rgba(236,233,227,1)" : "rgba(236,233,227,0.62)";
          lx.fillText(ch, X, y + fs * 0.86);
          bx.fillStyle = "rgb(110,134,255)";
          bx.fillText(ch, X, y + fs * 0.86);
        }
      }
      if (fine) {
        const ncw = nfs * 0.6;
        const nlh = nfs * 1.14;
        nx2.font = dx.font = lx.font = bx.font = `700 ${nfs}px ${mono}`;
        nx2.fillStyle = lx.fillStyle = "rgba(236,233,227,1)";
        dx.fillStyle = "rgba(236,233,227,0.075)";
        bx.fillStyle = "rgb(110,134,255)";
        for (let y = nameBox[1] - nlh; y < nameBox[1] + capH + nlh; y += nlh) {
          let line = CODE_LINES[li++ % CODE_LINES.length].trim();
          while (line.length < 600) line += " " + CODE_LINES[li++ % CODE_LINES.length].trim();
          let k = 0;
          for (let X = nx - ncw; X < nx + nw + ncw; X += ncw, k++) {
            if (!inName(X + ncw / 2, y + nlh / 2)) continue;
            let ch = line[k] ?? "#";
            if (ch === " ") ch = "#";
            nx2.fillText(ch, X, y + nfs * 0.86);
            dx.fillText(ch, X, y + nfs * 0.86);
            lx.fillText(ch, X, y + nfs * 0.86);
            bx.fillText(ch, X, y + nfs * 0.86);
          }
        }
      }
      if (nameBaked) bakeName();
      // Keep the copy area calm so the text over it stays readable.
      const calm = Math.max(0, copyTop - 16);
      for (const [c, x] of [[lit, lx], [blue, bx]] as const) {
        void c;
        x.globalCompositeOperation = "destination-out";
        x.fillStyle = "rgba(0,0,0,0.85)";
        x.fillRect(0, calm, Math.min(W, 720), H - calm);
        x.globalCompositeOperation = "source-over";
      }
    };

    // Pointer state.
    const trail: { x: number; y: number; life: number }[] = [];
    const ripples: { x: number; y: number; t: number }[] = [];
    let px = -9999;
    let py = -9999;
    let lastMove = -9999;
    let ghostX = -9999;
    let ghostY = -9999;
    const flicks: { x: number; y: number; life: number }[] = [];
    const decodes: { x: number; y: number; w: number; h: number; life: number }[] = [];
    let sweeping = false;
    type Agent = { row: number; x: number; len: number; speed: number };
    const agents: Agent[] = [];
    const spawn = (a: Agent, anywhere: boolean) => {
      const rows = Math.max(1, Math.floor((H - gy0) / lh));
      a.row = Math.floor(Math.random() * rows);
      a.len = 12 + Math.floor(Math.random() * 30);
      a.speed = cw * (14 + Math.random() * 22);
      a.x = anywhere ? Math.random() * W : -Math.random() * W * 0.3;
    };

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

    // One soft dot, drawn once and then stamped: far cheaper than building
    // a new radial gradient for every point of the trail.
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 128;
    {
      const sx = sprite.getContext("2d")!;
      const g = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      sx.fillStyle = g;
      sx.fillRect(0, 0, 128, 128);
    }
    const blob = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, a: number) => {
      x.globalAlpha = Math.max(0, Math.min(1, a));
      x.drawImage(sprite, cx - r, cy - r, r * 2, r * 2);
      x.globalAlpha = 1;
    };

    let raf = 0;
    let visible = true;
    let t0 = performance.now();
    let prev = t0;

    // Everything lit in one frame is gathered per layer and composited in a
    // single pass, so each frame costs a handful of canvas copies, not dozens.
    type Job = { r: [number, number, number, number]; draw: (x: CanvasRenderingContext2D) => void };
    const litQ: Job[] = [];
    const blueQ: Job[] = [];
    const queue = (q: Job[], r: [number, number, number, number], draw: (x: CanvasRenderingContext2D) => void) => {
      q.push({ r, draw });
    };
    const flush = (layerCanvas: HTMLCanvasElement, q: Job[]) => {
      if (!q.length) return;
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (const j of q) {
        x0 = Math.min(x0, j.r[0]);
        y0 = Math.min(y0, j.r[1]);
        x1 = Math.max(x1, j.r[0] + j.r[2]);
        y1 = Math.max(y1, j.r[1] + j.r[3]);
      }
      const jobs = q.splice(0);
      mask(layerCanvas, [x0, y0, x1 - x0, y1 - y0], (x) => jobs.forEach((j) => j.draw(x)));
    };

    const frame = (now: number) => {
      raf = 0;
      // On phones the field keeps moving while a finger moves the page, as
      // long as the phone keeps up. It times its own frames during swipes:
      // if they run slow, it holds still while scrolling from then on, so
      // the scroll itself always stays smooth.
      const gap = now - tick;
      tick = now;
      if (lite && !still && now - t0 > 1300 && scrolling()) {
        if (!holdOnScroll && gap < 200) {
          swipeMs = swipeN ? swipeMs * 0.75 + gap * 0.25 : gap;
          if (++swipeN > 6 && swipeMs > 24) holdOnScroll = true;
        }
        if (holdOnScroll) {
          prev = now;
          if (visible) raf = requestAnimationFrame(frame);
          return;
        }
      }
      const t = (now - t0) / 1000;
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      // Opening: the code prints top to bottom, a line at a time, in 0.6s;
      // then the name lights up, and only then do the glows come in.
      const PRINT = 0.6;
      const LIGHT = 0.55;
      const tp = still ? 1 : Math.min(1, t / PRINT);
      const tn = still ? 1 : Math.min(1, Math.max(0, (t - PRINT) / LIGHT));
      const nameA = tn < 0.5 ? 4 * tn * tn * tn : 1 - Math.pow(-2 * tn + 2, 3) / 2;
      const intro = tn;
      const rows = Math.ceil((H - gy0) / lh);
      const printed = tp >= 1 ? rows : Math.floor((1 - (1 - tp) * (1 - tp)) * rows);
      const scanY = tp >= 1 ? H : gy0 + printed * lh;
      if (!nameBaked && tn >= 1) bakeName();
      if (frameNo++ % (lite ? 8 : 4) === 0 || intro < 1) {
        // Slow drifting light over the code.
        const glows = [
          [W * 0.16 + Math.sin(t * 0.21) * W * 0.06, H * 0.8 + Math.cos(t * 0.17) * 40, W * 0.2],
          [W * 0.86 + Math.cos(t * 0.15) * W * 0.05, H * 0.2 + Math.sin(t * 0.19) * 50, W * 0.22],
          [W * 0.52 + Math.sin(t * 0.11) * W * 0.12, H * 0.95, W * 0.15],
        ];
        bctx.setTransform(1, 0, 0, 1, 0, 0);
        bctx.clearRect(0, 0, base.width, base.height);
        const sy = Math.round(scanY * dpr);
        if (sy > 0) bctx.drawImage(dim, 0, 0, dim.width, Math.min(sy, dim.height), 0, 0, dim.width, Math.min(sy, dim.height));
        if (!nameBaked && nameA > 0) {
          bctx.globalAlpha = nameA;
          bctx.drawImage(nameL, 0, 0);
          bctx.globalAlpha = 1;
        }
        if (nameA > 0) for (const [gx, gy, gr] of glows) mask(lit, [gx - gr, gy - gr, gr * 2, gr * 2], (x) => blob(x, gx, gy, gr, 0.32 * nameA), bctx);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "copy";
      ctx.drawImage(base, 0, 0);
      ctx.globalCompositeOperation = "source-over";

      // The line being printed shows in blue, like a terminal cursor row.
      if (tp < 1 && printed > 0) {
        const ly = gy0 + (printed - 1) * lh;
        queue(blueQ, [0, ly, W, lh], (x) => {
          x.fillStyle = "#fff";
          x.fillRect(0, ly, W, lh);
        });
      }

      if (!still && intro >= 1) {
        // A few cursors keep typing through the code on their own.
        for (const a of agents) {
          a.x += a.speed * dt;
          if (a.x - a.len * cw > W) spawn(a, false);
          const y = gy0 + a.row * lh;
          const x1 = a.x - a.len * cw;
          queue(litQ, [x1, y, a.len * cw + cw, lh], (x) => {
            const g = x.createLinearGradient(x1, 0, a.x, 0);
            g.addColorStop(0, "rgba(255,255,255,0)");
            g.addColorStop(1, "rgba(255,255,255,0.95)");
            x.fillStyle = g;
            x.fillRect(x1, y, a.len * cw, lh);
          });
          if (Math.floor(t * 2.4 + a.row) % 2 === 0) queue(blueQ, [a.x, y, cw, lh], (x) => {
            x.fillStyle = "#fff";
            x.fillRect(a.x, y, cw, lh);
          });
        }

        // Every few seconds a slanted band of light sweeps the whole field,
        // eased in and out. It wakes the dim code, flashes the name blue and
        // runs on through the headline below.
        const PERIOD = 5.5;
        const DUR = 2.4;
        const ph = ((t + 1.2) % PERIOD) / DUR;
        if (ph < 1) {
          const e = ph < 0.5 ? 4 * ph * ph * ph : 1 - Math.pow(-2 * ph + 2, 3) / 2;
          const skew = H * 0.32;
          const bw = Math.max(140, W * 0.09);
          const bx = -bw - skew + (W + bw * 2 + skew * 2) * e;
          const band = (x: CanvasRenderingContext2D, alpha: number, width: number) => {
            x.save();
            x.transform(1, 0, -skew / H, 1, skew, 0);
            const g = x.createLinearGradient(bx - width, 0, bx + width, 0);
            g.addColorStop(0, "rgba(255,255,255,0)");
            g.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
            g.addColorStop(1, "rgba(255,255,255,0)");
            x.fillStyle = g;
            x.fillRect(bx - width, 0, width * 2, H);
            x.restore();
          };
          queue(litQ, [bx - bw, 0, bw * 2 + skew, H], (x) => band(x, 0.75, bw));
          const [nx, ny, nw, nh] = nameBox;
          queue(blueQ, [nx - 10, ny - 10, nw + 20, nh + 20], (x) => {
            x.save();
            x.beginPath();
            x.rect(nx - 10, ny - 10, nw + 20, nh + 20);
            x.clip();
            band(x, 0.95, bw * 0.55);
            x.restore();
          });
          const hy = H - 80;
          h1.style.setProperty("--b", `${bx + ((H - hy) * skew) / H}px`);
          sweeping = true;
        } else if (sweeping) {
          h1.style.setProperty("--b", "-400px");
          sweeping = false;
        }

        // Now and then a block of code rewrites itself.
        if (Math.random() < dt * 0.9) {
          const cols = 8 + ((Math.random() * 18) | 0);
          const rows = 1 + ((Math.random() * 3) | 0);
          const rowsAll = Math.max(1, Math.floor((H - gy0) / lh));
          const r0 = (Math.random() * rowsAll) | 0;
          const c0 = (Math.random() * Math.max(1, (W - gx0) / cw - cols)) | 0;
          decodes.push({ x: gx0 + c0 * cw, y: gy0 + r0 * lh, w: cols * cw, h: rows * lh, life: 0.55 });
        }
        for (const d of decodes) d.life -= dt;
        while (decodes.length && decodes[0].life <= 0) decodes.shift();
        for (const d of decodes) {
          const a = d.life > 0.4 ? 1 : d.life / 0.4;
          queue(blueQ, [d.x, d.y, d.w, d.h], (x) => {
            for (let c = 0; c < d.w / cw; c++) {
              if (Math.random() < 0.55) continue;
              x.fillStyle = `rgba(255,255,255,${a})`;
              x.fillRect(d.x + c * cw, d.y, cw, d.h);
            }
          });
        }

        // Single characters in the name flicker blue now and then.
        if (Math.random() < dt * 9) {
          const [nx, ny, nw, nh] = nameBox;
          flicks.push({ x: nx + Math.random() * nw, y: ny + Math.random() * nh, life: 0.16 });
        }
        for (const f of flicks) f.life -= dt;
        while (flicks.length && flicks[0].life <= 0) flicks.shift();
        for (const f of flicks) {
          const cx = gx0 + Math.floor((f.x - gx0) / cw) * cw;
          const cy = gy0 + Math.floor((f.y - gy0) / lh) * lh;
          queue(blueQ, [cx, cy, cw, lh], (x) => {
            x.fillStyle = "#fff";
            x.fillRect(cx, cy, cw, lh);
          });
        }

        // When nobody is moving the pointer, a ghost cursor drifts by itself.
        if (now - lastMove > 2600) {
          const gx = W * (0.5 + 0.36 * Math.sin(t * 0.33));
          const gy = H * (0.46 + 0.24 * Math.sin(t * 0.51 + 1.2));
          if (Math.hypot(gx - ghostX, gy - ghostY) > 16) {
            trail.push({ x: gx, y: gy, life: 0.6 });
            if (trail.length > 48) trail.shift();
            ghostX = gx;
            ghostY = gy;
          }
        }
      }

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
        queue(blueQ, [minX - pad, minY - pad, maxX - minX + pad * 2, maxY - minY + pad * 2], (x) => {
          for (const p of trail) blob(x, p.x, p.y, 16 + 46 * p.life, Math.min(1, p.life * 1.4));
        });
      }
      if (ripples.length) {
        queue(blueQ, [0, 0, W, H], (x) => {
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
      flush(lit, litQ);
      flush(blue, blueQ);
      if (visible && !still) raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) * W) / r.width;
      const y = ((e.clientY - r.top) * H) / r.height;
      if (y < 0 || y > H) return;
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
      ripples.push({ x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height, t: 0 });
      if (still) frame(performance.now());
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        // Phones fire resize when the address bar slides in or out; the hero
        // keeps its size then, so there is nothing to rebuild.
        const r = canvas.getBoundingClientRect();
        if (Math.round(r.width) === W && Math.abs(Math.round(r.height) - H) < 2) return;
        build();
        if (!still) measureWords();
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
      if (!still) {
        measureWords();
        h1.style.setProperty("--b", "-400px");
        h1.classList.add("shimmer");
      }
      agents.length = 0;
      const count = W < 700 ? 3 : 5;
      for (let i = 0; i < count; i++) {
        const a: Agent = { row: 0, x: 0, len: 0, speed: 0 };
        spawn(a, true);
        agents.push(a);
      }
      t0 = performance.now();
      frame(t0);
      io.observe(canvas);
      const section = canvas.closest("section")!;
      section.addEventListener("pointermove", onMove, { passive: true });
      section.addEventListener("pointerdown", onDown);
      window.addEventListener("resize", onResize);
      document.addEventListener("visibilitychange", onVis);
    });

    return () => {
      cancelled = true;
      h1.classList.remove("shimmer");
      cancelAnimationFrame(raf);
      io.disconnect();
      const section = canvas.closest("section");
      section?.removeEventListener("pointermove", onMove);
      section?.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <section className="hero" id="intro" ref={sec} data-cursor="Click for a ripple">
      <div className="code" aria-hidden="true">
        <canvas ref={ref} />
      </div>
      <h1>
        <span className="who mono">
          <span className="mask">
            <span data-hero-in>
              <span className="dotmark pulse" aria-hidden="true" />
              <span className="scr">
                {person.name} · {person.status}
              </span>
            </span>
          </span>
        </span>
        <Words text="I build desktop apps, real-time tools and full-stack products," /> <Words text="and I ship them." className="muted" />
      </h1>
      <div className="hint mono" aria-hidden="true">
        <span className="mask">
          <span data-hero-in>
            <Clock />
          </span>
        </span>
        <span className="mask">
          <span data-hero-in>Move to light it up · click to ripple</span>
        </span>
        <span className="mask">
          <span data-hero-in>Scroll</span>
        </span>
        <span className="drop" />
      </div>
    </section>
  );
}
