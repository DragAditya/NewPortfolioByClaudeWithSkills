"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { gsap } from "gsap";
import { coins, type Coin } from "@/lib/content";
import { finePointer, lowPower, reducedMotion, scrolling, wideLayout } from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger);

// Coin texture size. Phones get 1024: the coin is small there, and five
// coins of 2048px maps would take hundreds of MB of graphics memory.
let S = 2048;

/**
 * Draws one coin face as a mask: white is the raised design, black is the
 * polished field. The same mask becomes the colour, roughness and height maps.
 */
function faceMask(coin: Coin, sans: string) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  const C = S / 2;
  x.fillStyle = "#000";
  x.fillRect(0, 0, S, S);
  x.fillStyle = "#fff";
  x.strokeStyle = "#fff";

  // A row of beads just inside the rim.
  const beads = 120;
  for (let i = 0; i < beads; i++) {
    const a = (i / beads) * Math.PI * 2;
    x.beginPath();
    x.arc(C + Math.cos(a) * S * 0.468, C + Math.sin(a) * S * 0.468, S * 0.0062, 0, Math.PI * 2);
    x.fill();
  }
  x.lineWidth = S * 0.006;
  x.beginPath();
  x.arc(C, C, S * 0.445, 0, Math.PI * 2);
  x.stroke();
  x.lineWidth = S * 0.004;
  x.beginPath();
  x.arc(C, C, S * 0.335, 0, Math.PI * 2);
  x.stroke();

  // Lettering around the edge, spaced to fill the whole ring.
  const ring = coin.ring;
  x.font = `600 ${S * 0.05}px ${sans}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  const R = S * 0.39;
  const widths = [...ring].map((ch) => x.measureText(ch).width + S * 0.006);
  const sum = widths.reduce((a, b) => a + b, 0);
  const scale = (Math.PI * 2 * R) / sum;
  let a = -Math.PI / 2;
  [...ring].forEach((ch, i) => {
    const w = widths[i] * scale;
    const mid = a + w / 2 / R;
    x.save();
    x.translate(C + Math.cos(mid) * R, C + Math.sin(mid) * R);
    x.rotate(mid + Math.PI / 2);
    x.fillText(ch, 0, 0);
    x.restore();
    a += w / R;
  });

  // The big figure, fitted inside the inner ring.
  let size = S * 0.3;
  x.font = `700 ${size}px ${sans}`;
  const supSize = () => size * 0.36;
  const supW = () => {
    if (!coin.sup) return 0;
    x.font = `700 ${supSize()}px ${sans}`;
    const w = x.measureText(coin.sup).width + size * 0.03;
    x.font = `700 ${size}px ${sans}`;
    return w;
  };
  const maxW = S * 0.52;
  while (x.measureText(coin.big).width + supW() > maxW && size > 80) {
    size -= 8;
    x.font = `700 ${size}px ${sans}`;
  }
  const w = x.measureText(coin.big).width;
  const sw = supW();
  const left = C - (w + sw) / 2;
  x.textAlign = "left";
  x.textBaseline = "alphabetic";
  const m = x.measureText(coin.big);
  const capH = m.actualBoundingBoxAscent;
  const base = C + capH / 2;
  x.fillText(coin.big, left, base);
  if (coin.sup) {
    x.font = `700 ${supSize()}px ${sans}`;
    x.fillText(coin.sup, left + w + size * 0.03, base - capH + supSize() * 0.72);
  }

  // A short rule and a dot under the figure.
  x.fillRect(C - S * 0.05, C + capH / 2 + S * 0.05, S * 0.1, S * 0.006);
  return c;
}

/**
 * Maps the mask's black and white to two grey levels by compositing, not by
 * touching pixels, so building every coin takes milliseconds.
 */
function levels(mask: HTMLCanvasElement, lo: number, hi: number, soften = 0) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  let src: HTMLCanvasElement = mask;
  if (soften > 0) {
    // Downscale and back up for a soft bevel; works in every browser.
    const small = document.createElement("canvas");
    small.width = small.height = Math.round(S / soften);
    const sx = small.getContext("2d")!;
    sx.imageSmoothingQuality = "high";
    sx.drawImage(mask, 0, 0, small.width, small.height);
    src = small;
  }
  x.fillStyle = `rgb(${lo},${lo},${lo})`;
  x.fillRect(0, 0, S, S);
  x.globalCompositeOperation = "lighter";
  x.globalAlpha = (hi - lo) / 255;
  x.imageSmoothingQuality = "high";
  x.drawImage(src, 0, 0, S, S);
  return c;
}

/** A soft round shadow for the floor under the coin. */
function shadowCanvas() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(20,18,14,0.55)");
  g.addColorStop(0.55, "rgba(20,18,14,0.18)");
  g.addColorStop(1, "rgba(20,18,14,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return c;
}

export default function Proof() {
  const section = useRef<HTMLElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const ghosts = useRef<HTMLDivElement>(null);
  const waveEl = useRef<HTMLSpanElement>(null);
  const [idx, setIdx] = useState(0);
  const [webgl, setWebgl] = useState(true);
  const api = useRef<{ goTo: (i: number) => void; step: (d: number) => void; toss: () => void }>({ goTo: () => {}, step: () => {}, toss: () => {} });
  // The coin turns every 3 seconds while the section is on screen; the ring
  // fills to show when the next one is coming. Holding the coin pauses it.
  const TURN_MS = 3000;
  const [onScreen, setOnScreen] = useState(false);
  const [hold, setHold] = useState(false);
  const [auto, setAuto] = useState(false);
  const holdRef = useRef(setHold);
  useEffect(() => setAuto(!reducedMotion()), []);
  useEffect(() => {
    const sec = section.current;
    if (!sec) return;
    const io = new IntersectionObserver(([en]) => setOnScreen(en.isIntersecting), { threshold: 0.45 });
    io.observe(sec);
    return () => io.disconnect();
  }, []);
  const running = auto && onScreen && !hold;
  useEffect(() => {
    if (!running) return;
    // On phones, never flip mid-swipe: wait until the finger lets go, so the
    // 3D turn doesn't compete with scrolling for the same frames.
    const phone = lowPower();
    let id = 0;
    const turn = () => {
      if (phone && scrolling()) id = window.setTimeout(turn, 160);
      else api.current.step(1);
    };
    id = window.setTimeout(turn, TURN_MS);
    return () => window.clearTimeout(id);
  }, [idx, running]);

  useEffect(() => {
    const host = holder.current;
    const sec = section.current;
    if (!host || !sec) return;
    let disposed = false;
    const cleanups: Array<() => void> = [];
    const still = reducedMotion();
    const lite = lowPower();
    S = lite ? 1024 : 2048;
    const shared = { target: 0, entry: still ? 1 : 0, toss: 0 };
    // The coin's turn is a tween, not a chase: it eases in, crosses side-on
    // at full speed (where the face swaps) and eases out. A new request
    // mid-flight carries on from the current speed instead of restarting.
    const motion = { p: 0 };
    let kick = () => {};
    const N = coins.length;
    const go = (to: number) => {
      shared.target = to;
      const dist = Math.abs(to - motion.p);
      const busy = gsap.isTweening(motion);
      gsap.to(motion, {
        p: to,
        duration: still ? 0 : Math.min(2, 1.1 + 0.22 * Math.max(0, dist - 1)),
        ease: busy ? "power2.out" : "power2.inOut",
        overwrite: true,
      });
      kick();
    };

    // No pin: the coins never hold the page. They turn on their own while the
    // section is on screen, and the list, arrow keys and drag pick one.
    const wrap = (i: number) => ((i % N) + N) % N;
    api.current.goTo = (i: number) => {
      const cur = Math.round(shared.target);
      let d = wrap(i - cur);
      if (d > N / 2) d -= N;
      go(cur + d);
    };
    api.current.step = (d: number) => {
      go(Math.round(shared.target) + d);
    };
    // The coin drops in, spinning, while the section rises into view.
    if (!still) {
      const entry = ScrollTrigger.create({
        trigger: sec,
        start: "top bottom",
        end: "top 15%",
        onUpdate: (self) => {
          shared.entry = self.progress;
        },
      });
      cleanups.push(() => entry.kill());
    }
    api.current.toss = () => {
      if (still) return;
      gsap.to(shared, { toss: shared.toss + 1, duration: 1.1, ease: "expo.out" });
    };

    // Setup is split into small steps. Between steps it waits for a quiet
    // moment, and on phones for the finger to stop scrolling, so no single
    // frame carries the whole cost.
    const calm = () =>
      new Promise<void>((resolve) => {
        const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
        const go = () => {
          if (lite && scrolling()) window.setTimeout(go, 140);
          else if (ric) ric(() => resolve(), { timeout: 400 });
          else window.setTimeout(resolve, 30);
        };
        go();
      });

    const init = async () => {
      const THREE = await import("three");
      await (document.fonts?.ready ?? Promise.resolve());
      await calm();
      if (disposed) return;

      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        setWebgl(false);
        return;
      }
      host.prepend(canvas);
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      // A studio of soft boxes for the metal to reflect: the polished field
      // shows the darker room, the frosted lettering catches the light.
      const studio = new THREE.Scene();
      studio.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x45464c, side: THREE.BackSide })));
      const box = (w: number, h: number, pos: [number, number, number], color: number, power: number) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
        m.position.set(...pos);
        m.lookAt(0, 0, 0);
        studio.add(m);
      };
      box(10, 6, [-5, 6, 6], 0xffffff, 3.4);
      box(2.6, 14, [8, 0, 3], 0xffffff, 2.6);
      box(14, 2, [0, -7, 5], 0xfff4e6, 1.8);
      box(4, 4, [4, -4, -7], 0x4361ff, 1.4);
      box(8, 4, [0, 8, -4], 0xffffff, 2);
      box(3, 10, [-8, -1, 2], 0xffffff, 1.4);
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(studio, 0.015).texture;
      await calm();
      if (disposed) {
        pmrem.dispose();
        renderer.dispose();
        return;
      }

      const scene = new THREE.Scene();
      scene.environment = envTex;
      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
      camera.position.set(0, 0, 12);

      const sans = getComputedStyle(document.body).getPropertyValue("--font-geist-sans").trim() || "sans-serif";
      const aniso = Math.min(lite ? 4 : 16, renderer.capabilities.getMaxAnisotropy());
      const tex = (c: HTMLCanvasElement, srgb: boolean) => {
        const t = new THREE.CanvasTexture(c);
        t.anisotropy = aniso;
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      // Every coin is built and sent to the GPU ahead of time, one per idle
      // moment so no single frame stalls, and no flip ever waits.
      type Face = { map: import("three").Texture; rough: import("three").Texture; bump: import("three").Texture };
      const faces: (Face | undefined)[] = coins.map(() => undefined);
      const build = (i: number): Face => {
        const ready = faces[i];
        if (ready) return ready;
        const m = faceMask(coins[i], sans);
        const f = { map: tex(levels(m, 196, 240), true), rough: tex(levels(m, 52, 165), false), bump: tex(levels(m, 0, 255, 6), false) };
        [f.map, f.rough, f.bump].forEach((t) => renderer.initTexture(t));
        faces[i] = f;
        return f;
      };
      build(0);
      await calm();
      if (disposed) return;
      const idle = (cb: () => void) => {
        const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
        return ric ? ric(cb, { timeout: 600 }) : window.setTimeout(cb, 60);
      };
      const buildRest = (i: number): void => {
        if (disposed || i >= coins.length) return;
        if (lite && scrolling()) {
          window.setTimeout(() => buildRest(i), 160);
          return;
        }
        build(i);
        idle(() => buildRest(i + 1));
      };
      idle(() => buildRest(1));

      const edgeC = document.createElement("canvas");
      edgeC.width = 4096;
      edgeC.height = 64;
      const ex = edgeC.getContext("2d")!;
      ex.fillStyle = "#000";
      ex.fillRect(0, 0, 4096, 64);
      ex.fillStyle = "#fff";
      const reeds = 220;
      for (let i = 0; i < reeds; i++) ex.fillRect((i * 4096) / reeds, 26, 4096 / reeds / 2, 12);
      const edgeTex = tex(edgeC, false);

      const metal = { metalness: 1, envMapIntensity: 1.15 };
      const faceMat = () => new THREE.MeshPhysicalMaterial({ ...metal, color: 0xffffff, map: faces[0]!.map, roughness: 1, roughnessMap: faces[0]!.rough, bumpMap: faces[0]!.bump, bumpScale: 3.2, clearcoat: 0.15, clearcoatRoughness: 0.2 });
      const front = faceMat();
      const back = faceMat();
      const rimMat = new THREE.MeshPhysicalMaterial({ ...metal, color: 0xd9dce2, roughness: 0.2, bumpMap: edgeTex, bumpScale: 2 });

      const R = 2;
      const T = 0.15;
      const FR = 1.8;
      const FZ = 0.112;
      const prof = [
        [FR - 0.001, FZ],
        [FR + 0.03, T - 0.002],
        [FR + 0.06, T + 0.004],
        [R - 0.05, T + 0.004],
        [R - 0.012, T - 0.016],
        [R, T - 0.045],
        [R, -(T - 0.045)],
        [R - 0.012, -(T - 0.016)],
        [R - 0.05, -(T + 0.004)],
        [FR + 0.06, -(T + 0.004)],
        [FR + 0.03, -(T - 0.002)],
        [FR - 0.001, -FZ],
      ].map(([r, y]) => new THREE.Vector2(r, y));
      const rimGeo = new THREE.LatheGeometry(prof, 320);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.rotation.x = Math.PI / 2;
      const faceGeo = new THREE.CircleGeometry(FR, 256);
      const frontMesh = new THREE.Mesh(faceGeo, front);
      frontMesh.position.z = FZ;
      const backMesh = new THREE.Mesh(faceGeo, back);
      backMesh.position.z = -FZ;
      backMesh.rotation.y = Math.PI;

      const spin = new THREE.Group();
      spin.add(rim, frontMesh, backMesh);
      const tilt = new THREE.Group();
      tilt.add(spin);
      scene.add(tilt);

      // The soft shadow on the floor under the coin.
      const shadowTex = new THREE.CanvasTexture(shadowCanvas());
      const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
      const shadowGeo = new THREE.PlaneGeometry(1, 1);
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(0, -2.55, -0.5);
      scene.add(shadow);

      const key = new THREE.DirectionalLight(0xffffff, 1.2);
      key.position.set(-4, 5, 6);
      scene.add(key);
      const flash = new THREE.PointLight(0x4361ff, 0, 14);
      flash.position.set(2.5, -1.5, 3);
      scene.add(flash);

      const YAW = -0.42;
      let drag = 0;
      let dragTarget = 0;
      let mx = 0;
      let my = 0;
      let px = 0;
      let py = 0;
      let shown = 0;
      let flashT = 0;
      let raf = 0;
      let visible = false;
      const t0 = performance.now();
      let prev = t0;

      // Start sharp; if this machine can't keep up, drop the resolution a notch.
      let dprCap = lite ? 1.5 : 2;
      let slow = 0;
      let frames = 0;
      const size = () => {
        const r = host.getBoundingClientRect();
        const w = Math.max(1, r.width);
        const h = Math.max(1, r.height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.position.z = w / h < 1 ? 12 / (w / h) : 12;
        camera.updateProjectionMatrix();
      };

      const render = (now: number) => {
        raf = 0;
        const t = (now - t0) / 1000;
        const dt = Math.min(0.05, (now - prev) / 1000);
        prev = now;
        if (lite && !still && scrolling() && !gsap.isTweening(motion)) {
          prev = now;
          if (visible) raf = requestAnimationFrame(render);
          return;
        }
        const p = motion.p;
        if (!still && dprCap > 1.25 && dt > 0) {
          frames++;
          slow += dt > 0.024 ? 1 : 0;
          if (frames === 90) {
            if (slow > 30) {
              dprCap -= 0.5;
              size();
            }
            frames = 0;
            slow = 0;
          }
        }
        drag += (dragTarget - drag) * (1 - Math.pow(0.002, dt));
        px += (mx - px) * (1 - Math.pow(0.02, dt));
        py += (my - py) * (1 - Math.pow(0.02, dt));

        const bob = still ? 0 : 1;
        const e = 1 - Math.pow(1 - shared.entry, 3);
        // The face that shows flips only when the coin is exactly side-on.
        const base = YAW + p * Math.PI + drag + px * 0.38;
        const spinExtra = (1 - e) * Math.PI * 4 + shared.toss * Math.PI * 2;
        spin.rotation.y = base + spinExtra + Math.sin(t * 0.6) * 0.05 * bob;
        tilt.rotation.x = 0.16 + py * 0.3 + Math.sin(t * 0.8) * 0.035 * bob;
        tilt.rotation.z = 0.05 + Math.sin(t * 0.5) * 0.02 * bob;
        const lift = Math.sin(t * 1.1) * 0.07 * bob + (1 - e) * 3.2 + Math.sin(Math.min(1, shared.toss % 1 || 0) * Math.PI) * 0.6;
        tilt.position.y = lift;
        // The shadow tightens as the coin comes down to it.
        const sh = 3.6 - lift * 0.5;
        shadow.scale.set(sh, sh * 0.32, 1);
        shadowMat.opacity = Math.max(0, 0.9 - lift * 0.25) * e;
        scene.environmentRotation.y = Math.sin(t * 0.25) * 0.5 * bob;

        const next = (((Math.floor((base - Math.PI / 2) / Math.PI) + 1) % N) + N) % N;
        if (next !== shown) {
          shown = next;
          const f = build(shown);
          for (const m of [front, back]) {
            m.map = f.map;
            m.roughnessMap = f.rough;
            m.bumpMap = f.bump;
          }
          const gs = ghosts.current?.children;
          if (gs) for (let g = 0; g < gs.length; g++) gs[g].classList.toggle("on", g === shown);
          if (!still && waveEl.current?.animate) {
            waveEl.current.animate(
              [
                { transform: "scale(0.9)", opacity: 0.8 },
                { transform: "scale(1.45)", opacity: 0 },
              ],
              { duration: 1100, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
            );
          }
          // The text follows in a low-priority render so the frame isn't held up.
          startTransition(() => setIdx(shown));
          flashT = 1;
        }
        flashT = Math.max(0, flashT - dt * 1.6);
        flash.intensity = 9 * flashT * flashT;

        renderer.render(scene, camera);
        if (visible && !still) raf = requestAnimationFrame(render);
      };
      kick = () => {
        if (!raf) raf = requestAnimationFrame(render);
      };

      size();
      // Compile the shaders now rather than on the first visible frame.
      await calm();
      if (disposed) return;
      // compileAsync lets the GPU driver build shaders in the background
      // where it supports that, instead of stalling the page.
      await renderer.compileAsync(scene, camera);
      if (disposed) return;
      render(performance.now());

      const ro = new ResizeObserver(() => {
        size();
        kick();
      });
      ro.observe(host);
      const io = new IntersectionObserver(([en]) => {
        visible = en.isIntersecting;
        if (visible) kick();
      });
      io.observe(host);

      // Drag to spin it; it settles back when you let go. A tap tosses it.
      let startX = 0;
      let dragging = false;
      let moved = 0;
      const down = (ev: PointerEvent) => {
        holdRef.current(true);
        dragging = true;
        moved = 0;
        startX = ev.clientX;
        canvas.setPointerCapture(ev.pointerId);
      };
      const move = (ev: PointerEvent) => {
        if (dragging) {
          dragTarget = (ev.clientX - startX) * 0.012;
          moved = Math.max(moved, Math.abs(ev.clientX - startX));
        }
        if (still) kick();
      };
      const up = () => {
        holdRef.current(false);
        if (dragging && moved < 4) api.current.toss();
        // A long enough drag flips to the next coin and stays there.
        const flips = Math.round(dragTarget / Math.PI);
        if (dragging && flips) {
          gsap.killTweensOf(motion);
          motion.p += flips;
          drag -= flips * Math.PI;
          go(Math.round(shared.target) + flips);
        }
        dragging = false;
        dragTarget = 0;
        if (still) kick();
      };
      const look = (ev: PointerEvent) => {
        const r = host.getBoundingClientRect();
        mx = gsap.utils.clamp(-1, 1, ((ev.clientX - r.left) / r.width - 0.5) * 2);
        my = gsap.utils.clamp(-1, 1, ((ev.clientY - r.top) / r.height - 0.5) * 2);
      };
      const unlook = () => {
        mx = 0;
        my = 0;
      };
      canvas.addEventListener("pointerdown", down);
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerup", up);
      canvas.addEventListener("pointercancel", up);
      if (finePointer()) {
        sec.addEventListener("pointermove", look, { passive: true });
        sec.addEventListener("pointerleave", unlook);
      }

      cleanups.push(() => {
        cancelAnimationFrame(raf);
        gsap.killTweensOf(motion);
        ro.disconnect();
        io.disconnect();
        canvas.removeEventListener("pointerdown", down);
        canvas.removeEventListener("pointermove", move);
        canvas.removeEventListener("pointerup", up);
        canvas.removeEventListener("pointercancel", up);
        sec.removeEventListener("pointermove", look);
        sec.removeEventListener("pointerleave", unlook);
        faces.forEach((f) => f && [f.map, f.rough, f.bump].forEach((t) => t.dispose()));
        [edgeTex, envTex, shadowTex].forEach((t) => t.dispose());
        [front, back, rimMat, shadowMat].forEach((m) => m.dispose());
        rimGeo.dispose();
        faceGeo.dispose();
        shadowGeo.dispose();
        studio.traverse((o) => {
          const mesh = o as InstanceType<typeof THREE.Mesh>;
          if (mesh.isMesh) {
            mesh.geometry.dispose();
            (mesh.material as InstanceType<typeof THREE.Material>).dispose();
          }
        });
        pmrem.dispose();
        renderer.dispose();
        canvas.remove();
      });
    };

    // Build the coins early, in a quiet moment after the page has loaded, or
    // straight away if the section is already close.
    let started = false;
    const start = () => {
      if (started || disposed) return;
      started = true;
      near.disconnect();
      init();
    };
    // On phones, wait for a pause in scrolling before doing the heavy setup.
    const startCalm = () => (disposed ? undefined : lite && scrolling() ? window.setTimeout(startCalm, 160) : start());
    const near = new IntersectionObserver(([en]) => en.isIntersecting && startCalm(), { rootMargin: "150% 0px 150% 0px" });
    near.observe(sec);
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    // Phones build the coins only once you get close, so the work never lands
    // while you're scrolling the top of the page.
    // Loading the 3D library is one block of work that can't be split, so
    // phones do it early, in a still moment while you're reading the top of
    // the page, instead of in the middle of a swipe later on.
    // Then they carry on and build the coins straight away, one small step
    // per quiet moment, so the coin is ready long before you reach it.
    const preload = () =>
      disposed ? undefined : scrolling() ? window.setTimeout(preload, 200) : void import("three").then(() => startCalm());
    const idleId = lite
      ? window.setTimeout(() => (ric ? ric(preload, { timeout: 1500 }) : preload()), 1600)
      : window.setTimeout(() => (ric ? ric(start, { timeout: 2000 }) : start()), 2500);
    cleanups.push(() => {
      near.disconnect();
      window.clearTimeout(idleId);
    });

    return () => {
      disposed = true;
      cleanups.forEach((f) => f());
    };
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      api.current.step(1);
    }
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      api.current.step(-1);
    }
  };

  const c = coins[idx];
  const n = String(idx + 1).padStart(2, "0");
  const total = String(coins.length).padStart(2, "0");
  const seg = 360 / coins.length;

  return (
    <section className="proof" id="proof" ref={section} aria-labelledby="proof-title">
      <div className="left">
        <div>
          <p className="ch mono" data-rise>
            Proof ·{" "}
            <b className="roll" key={n}>
              {n}
            </b>{" "}
            / {total}
          </p>
          <h2 id="proof-title" data-split>
            Minted, not claimed.
          </h2>
        </div>
        <div className="now" aria-live="polite" key={idx}>
          <p className="k mono">
            {n} · {c.kicker}
          </p>
          <h3>
            {c.title.split(" ").map((w, i) => (
              <span key={i}>
                <span className="w">
                  <span style={{ animationDelay: `${0.04 * i}s` }}>{w}</span>
                </span>{" "}
              </span>
            ))}
          </h3>
          <p>{c.body}</p>
        </div>
        <ol onKeyDown={onKey} data-rise>
          {coins.map((coin, i) => (
            <li key={coin.list}>
              <button type="button" aria-current={i === idx ? "true" : undefined} onClick={() => api.current.goTo(i)}>
                <span>{coin.list}</span>
                <i>{String(i + 1).padStart(2, "0")}</i>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="coin-stage" ref={holder} data-cursor="Drag to spin · click to toss">
        <div className="ghosts" ref={ghosts} aria-hidden="true">
          {coins.map((g, i) => (
            <p key={i} className={i === 0 ? "ghost on" : "ghost"}>
              {g.big}
              {g.sup && <sup>{g.sup}</sup>}
            </p>
          ))}
        </div>
        <svg className="ring" viewBox="-100 -100 200 200" aria-hidden="true">
          <circle r="96" className="track" />
          {coins.map((_, i) => {
            const a0 = ((i * seg - 90 + 4) * Math.PI) / 180;
            const a1 = (((i + 1) * seg - 90 - 4) * Math.PI) / 180;
            const d = `M ${96 * Math.cos(a0)} ${96 * Math.sin(a0)} A 96 96 0 0 1 ${96 * Math.cos(a1)} ${96 * Math.sin(a1)}`;
            const am = (((i + 0.5) * seg - 90) * Math.PI) / 180;
            return (
              <g key={i} className={i === idx ? "seg on" : i < idx ? "seg done" : "seg"}>
                <path d={d} />
                {i === idx && running && <path key={`f${idx}`} d={d} pathLength={1} className="fill" style={{ animationDuration: `${TURN_MS}ms` }} />}
                <text x={86 * Math.cos(am)} y={86 * Math.sin(am) + 2}>
                  {String(i + 1).padStart(2, "0")}
                </text>
              </g>
            );
          })}
          <g
            key={`p${idx}-${running}`}
            className={running ? "pip run" : "pip"}
            style={{ "--a0": `${idx * seg + 4}deg`, "--a1": `${(idx + 1) * seg - 4}deg`, transform: `rotate(${(idx + (running ? 0 : 0.5)) * seg + (running ? 4 : 0)}deg)`, animationDuration: `${TURN_MS}ms` } as React.CSSProperties}
          >
            <circle cx="0" cy="-96" r="3.2" />
          </g>
        </svg>
        <span className="wave" ref={waveEl} aria-hidden="true" />
        {!webgl && (
          <div className="coin-fallback" aria-hidden="true">
            <span>
              {c.big}
              {c.sup}
            </span>
          </div>
        )}
        <p className="hint mono" aria-hidden="true">
          Next coin every 3 seconds
          <br />
          Drag to spin · click to toss
        </p>
      </div>
    </section>
  );
}
