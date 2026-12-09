"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { gsap } from "gsap";
import { coins, type Coin } from "@/lib/content";
import { finePointer, reducedMotion, wideLayout } from "@/lib/motion";
import { glideTo } from "@/lib/scroll";
import { settleOnSteps } from "@/lib/snap";

gsap.registerPlugin(ScrollTrigger);

const S = 2048;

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

/** Maps the mask's black and white to two grey levels. */
function levels(mask: HTMLCanvasElement, lo: number, hi: number, soften = 0) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  if (soften > 0) {
    // Downscale and back up for a soft bevel; works in every browser.
    const small = document.createElement("canvas");
    small.width = small.height = Math.round(S / soften);
    const sx = small.getContext("2d")!;
    sx.imageSmoothingQuality = "high";
    sx.drawImage(mask, 0, 0, small.width, small.height);
    x.imageSmoothingQuality = "high";
    x.drawImage(small, 0, 0, S, S);
  } else {
    x.drawImage(mask, 0, 0);
  }
  const img = x.getImageData(0, 0, S, S);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = lo + (hi - lo) * (d[i] / 255);
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return c;
}

export default function Proof() {
  const section = useRef<HTMLElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const [webgl, setWebgl] = useState(true);
  const api = useRef<{ goTo: (i: number) => void } | null>(null);

  useEffect(() => {
    const host = holder.current;
    const sec = section.current;
    if (!host || !sec) return;
    let disposed = false;
    const cleanups: Array<() => void> = [];
    const still = reducedMotion();
    const shared = { target: 0 };

    // The pin is created straight away (not after three.js loads) so every
    // ScrollTrigger below it measures the page correctly.
    let st: ScrollTrigger | null = null;
    if (wideLayout() && !still) {
      st = ScrollTrigger.create({
        trigger: sec,
        start: "top top",
        end: `+=${(coins.length - 1) * 75}%`,
        pin: true,
        onUpdate: (self) => {
          shared.target = self.progress * (coins.length - 1);
        },
      });
      cleanups.push(settleOnSteps(st, coins.map((_, i) => i / (coins.length - 1))));
    }
    api.current = {
      goTo: (i: number) => {
        if (st) glideTo(st.start + (i / (coins.length - 1)) * (st.end - st.start) + 1, 1.2);
        else shared.target = i;
      },
    };
    cleanups.push(() => st?.kill());

    // Load three.js and build the coin only when the section is getting
    // close, so the first screen never waits on it.
    const init = async () => {
      const THREE = await import("three");
      await (document.fonts?.ready ?? Promise.resolve());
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

      // A dark studio with a few soft boxes: the polished field reflects the
      // dark room, the frosted lettering catches the light. That contrast is
      // what makes the text readable.
      const studio = new THREE.Scene();
      const room = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x3a3b40, side: THREE.BackSide }));
      studio.add(room);
      const box = (w: number, h: number, pos: [number, number, number], color: number, power: number) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
        m.position.set(...pos);
        m.lookAt(0, 0, 0);
        studio.add(m);
      };
      box(10, 6, [-5, 6, 6], 0xffffff, 3.4);
      box(2.6, 14, [8, 0, 3], 0xffffff, 2.6);
      box(14, 2, [0, -7, 5], 0xffffff, 1.6);
      box(4, 4, [4, -4, -7], 0x4361ff, 1.4);
      box(8, 4, [0, 8, -4], 0xffffff, 2);
      box(3, 10, [-8, -1, 2], 0xffffff, 1.4);
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(studio, 0.015).texture;

      const scene = new THREE.Scene();
      scene.environment = envTex;
      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
      camera.position.set(0, 0, 12);

      const sans = getComputedStyle(document.body).getPropertyValue("--font-geist-sans").trim() || "sans-serif";
      const aniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
      const tex = (c: HTMLCanvasElement, srgb: boolean) => {
        const t = new THREE.CanvasTexture(c);
        t.anisotropy = aniso;
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };
      type Face = { map: InstanceType<typeof THREE.CanvasTexture>; rough: InstanceType<typeof THREE.CanvasTexture>; bump: InstanceType<typeof THREE.CanvasTexture> };
      const faces: Array<Face | undefined> = [];
      const faceOf = (i: number): Face => {
        if (!faces[i]) {
          const m = faceMask(coins[i], sans);
          faces[i] = {
            map: tex(levels(m, 196, 240), true),
            rough: tex(levels(m, 52, 165), false),
            bump: tex(levels(m, 0, 255, 6), false),
          };
        }
        return faces[i]!;
      };

      // Ridged edge: stripes only on the band of the profile that is the side.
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
      const faceMat = (f: Face) =>
        new THREE.MeshPhysicalMaterial({ ...metal, color: 0xffffff, map: f.map, roughness: 1, roughnessMap: f.rough, bumpMap: f.bump, bumpScale: 3.2, clearcoat: 0.15, clearcoatRoughness: 0.2 });
      const front = faceMat(faceOf(0));
      const back = faceMat(faceOf(0));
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

      const key = new THREE.DirectionalLight(0xffffff, 1.2);
      key.position.set(-4, 5, 6);
      scene.add(key);
      const flash = new THREE.PointLight(0x4361ff, 0, 14);
      flash.position.set(2.5, -1.5, 3);
      scene.add(flash);

      // Warm the other faces up in idle time so flipping never stalls.
      let warm = 1;
      const warmNext = () => {
        if (disposed || warm >= coins.length) return;
        faceOf(warm++);
        const ric = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
        if (ric) ric(warmNext);
        else window.setTimeout(warmNext, 120);
      };
      window.setTimeout(warmNext, 400);

      // State. p is the coin position: 0 = first coin, 1 = second, and so on.
      const YAW = -0.42;
      let p = shared.target;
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

      const size = () => {
        const r = host.getBoundingClientRect();
        const w = Math.max(1, r.width);
        const h = Math.max(1, r.height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
        const ease = still ? 1 : 1 - Math.pow(0.0009, dt);
        p += (shared.target - p) * ease;
        drag += (dragTarget - drag) * (1 - Math.pow(0.002, dt));
        px += (mx - px) * (1 - Math.pow(0.02, dt));
        py += (my - py) * (1 - Math.pow(0.02, dt));

        const bob = still ? 0 : 1;
        const yaw = YAW + p * Math.PI + drag + px * 0.38 + Math.sin(t * 0.6) * 0.05 * bob;
        spin.rotation.y = yaw;
        tilt.rotation.x = 0.16 + py * 0.3 + Math.sin(t * 0.8) * 0.035 * bob;
        tilt.rotation.z = 0.05 + Math.sin(t * 0.5) * 0.02 * bob;
        tilt.position.y = Math.sin(t * 1.1) * 0.07 * bob;
        // Slowly turn the light so the shine moves over the metal.
        scene.environmentRotation.y = Math.sin(t * 0.25) * 0.5 * bob;

        // Which coin is showing flips only when the coin is exactly side-on,
        // so you never see one face turn into another.
        const next = Math.min(coins.length - 1, Math.max(0, Math.floor((yaw - Math.PI / 2) / Math.PI) + 1));
        if (next !== shown) {
          shown = next;
          const f = faceOf(shown);
          for (const m of [front, back]) {
            m.map = f.map;
            m.roughnessMap = f.rough;
            m.bumpMap = f.bump;
          }
          setIdx(shown);
          flashT = 1;
        }
        flashT = Math.max(0, flashT - dt * 1.6);
        flash.intensity = 9 * flashT * flashT;

        renderer.render(scene, camera);
        if (visible && !still) raf = requestAnimationFrame(render);
      };
      const kick = () => {
        if (!raf) raf = requestAnimationFrame(render);
      };

      size();
      render(performance.now());

      const ro = new ResizeObserver(() => {
        size();
        kick();
      });
      ro.observe(host);
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) kick();
      });
      io.observe(host);

      // Drag to spin it; it settles back when you let go.
      let startX = 0;
      let dragging = false;
      const down = (e: PointerEvent) => {
        dragging = true;
        startX = e.clientX;
        canvas.setPointerCapture(e.pointerId);
      };
      const move = (e: PointerEvent) => {
        if (dragging) dragTarget = (e.clientX - startX) * 0.012;
        if (still) kick();
      };
      const up = () => {
        dragging = false;
        dragTarget = 0;
        if (still) kick();
      };
      const look = (e: PointerEvent) => {
        const r = host.getBoundingClientRect();
        mx = gsap.utils.clamp(-1, 1, ((e.clientX - r.left) / r.width - 0.5) * 2);
        my = gsap.utils.clamp(-1, 1, ((e.clientY - r.top) / r.height - 0.5) * 2);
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
        ro.disconnect();
        io.disconnect();
        canvas.removeEventListener("pointerdown", down);
        canvas.removeEventListener("pointermove", move);
        canvas.removeEventListener("pointerup", up);
        canvas.removeEventListener("pointercancel", up);
        sec.removeEventListener("pointermove", look);
        sec.removeEventListener("pointerleave", unlook);
        faces.forEach((f) => f && [f.map, f.rough, f.bump].forEach((t) => t.dispose()));
        [edgeTex, envTex].forEach((t) => t.dispose());
        [front, back, rimMat].forEach((m) => m.dispose());
        rimGeo.dispose();
        faceGeo.dispose();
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
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        init();
      },
      { rootMargin: "120% 0px 120% 0px" },
    );
    near.observe(sec);
    cleanups.push(() => near.disconnect());

    return () => {
      disposed = true;
      cleanups.forEach((f) => f());
      api.current = null;
    };
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      api.current?.goTo(Math.min(coins.length - 1, idx + 1));
    }
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      api.current?.goTo(Math.max(0, idx - 1));
    }
  };

  const c = coins[idx];
  const n = String(idx + 1).padStart(2, "0");
  const total = String(coins.length).padStart(2, "0");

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
          <h3>{c.title}</h3>
          <p>{c.body}</p>
        </div>
        <ol onKeyDown={onKey} data-rise>
          {coins.map((coin, i) => (
            <li key={coin.list}>
              <button type="button" aria-current={i === idx ? "true" : undefined} onClick={() => api.current?.goTo(i)}>
                <span>{coin.list}</span>
                <i>{String(i + 1).padStart(2, "0")}</i>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="coin-stage" ref={holder} data-cursor="Drag to spin it">
        {!webgl && (
          <div className="coin-fallback" aria-hidden="true">
            <span>
              {c.big}
              {c.sup}
            </span>
          </div>
        )}
        <p className="hint mono" aria-hidden="true">
          Scroll and the coin flips to the next one
          <br />
          Drag to spin it
        </p>
      </div>
    </section>
  );
}
