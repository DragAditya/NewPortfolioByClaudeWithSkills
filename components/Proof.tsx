"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { coins, type Coin } from "@/lib/content";
import { reducedMotion, wideLayout } from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger);

/** Draws one coin face as a height map: white is raised, black is the field. */
function faceCanvas(coin: Coin, sans: string, mirror: boolean) {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, S, S);
  if (mirror) {
    x.translate(S, 0);
    x.scale(-1, 1);
  }
  x.fillStyle = "#fff";
  x.strokeStyle = "#fff";
  x.lineWidth = 10;
  x.beginPath();
  x.arc(S / 2, S / 2, S * 0.455, 0, Math.PI * 2);
  x.stroke();
  x.lineWidth = 3;
  x.beginPath();
  x.arc(S / 2, S / 2, S * 0.33, 0, Math.PI * 2);
  x.stroke();

  // Lettering around the edge.
  x.font = `600 46px ${sans}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  const ring = coin.ring;
  const R = S * 0.395;
  const step = (Math.PI * 2) / ring.length;
  [...ring].forEach((ch, i) => {
    const a = -Math.PI / 2 + i * step;
    x.save();
    x.translate(S / 2 + Math.cos(a) * R, S / 2 + Math.sin(a) * R);
    x.rotate(a + Math.PI / 2);
    x.fillText(ch, 0, 0);
    x.restore();
  });

  // The big number, fitted inside the inner ring.
  let size = 300;
  x.font = `600 ${size}px ${sans}`;
  const supW = coin.sup ? 120 : 0;
  const maxW = S * 0.5;
  while (x.measureText(coin.big).width + supW > maxW && size > 80) {
    size -= 10;
    x.font = `600 ${size}px ${sans}`;
  }
  const w = x.measureText(coin.big).width;
  const left = S / 2 - (w + supW) / 2;
  x.textAlign = "left";
  x.fillText(coin.big, left, S / 2 + 10);
  if (coin.sup) {
    x.font = `600 104px ${sans}`;
    x.fillText(coin.sup, left + w + 6, S / 2 - size * 0.25);
  }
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
    const shared = { target: 0, kick: () => {} };

    // Create the pin straight away (not after three.js loads) so every
    // ScrollTrigger below it measures the page correctly.
    let st: ScrollTrigger | null = null;
    if (wideLayout() && !still) {
      st = ScrollTrigger.create({
        trigger: sec,
        start: "top top",
        end: `+=${(coins.length - 1) * 70}%`,
        pin: true,
        scrub: true,
        onUpdate: (self) => {
          shared.target = self.progress * (coins.length - 1);
          setIdx(Math.round(shared.target));
          shared.kick();
        },
      });
    }
    api.current = {
      goTo: (i: number) => {
        if (st) {
          const y = st.start + (i / (coins.length - 1)) * (st.end - st.start);
          window.scrollTo({ top: y + 1, behavior: "smooth" });
        } else {
          shared.target = i;
          setIdx(i);
          shared.kick();
        }
      },
    };
    cleanups.push(() => st?.kill());

    (async () => {
      const THREE = await import("three");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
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
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
      scene.environment = envTex;
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 0, 11.5);

      const sans = getComputedStyle(document.body).getPropertyValue("--font-geist-sans").trim() || "sans-serif";
      const toTex = (c: HTMLCanvasElement) => {
        const t = new THREE.CanvasTexture(c);
        t.center.set(0.5, 0.5);
        t.rotation = Math.PI / 2;
        t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        return t;
      };
      const fronts = coins.map((c) => toTex(faceCanvas(c, sans, false)));
      const backs = coins.map((c) => toTex(faceCanvas(c, sans, false)));

      const edgeC = document.createElement("canvas");
      edgeC.width = 512;
      edgeC.height = 16;
      const ex = edgeC.getContext("2d")!;
      ex.fillStyle = "#000";
      ex.fillRect(0, 0, 512, 16);
      ex.fillStyle = "#fff";
      for (let i = 0; i < 512; i += 4) ex.fillRect(i, 0, 2, 16);
      const edgeTex = new THREE.CanvasTexture(edgeC);
      edgeTex.wrapS = THREE.RepeatWrapping;
      edgeTex.repeat.set(6, 1);

      const faceMat = (t: InstanceType<typeof THREE.CanvasTexture>) =>
        new THREE.MeshPhysicalMaterial({ color: 0xd4d7dd, metalness: 1, roughness: 0.26, roughnessMap: t, bumpMap: t, bumpScale: 6, clearcoat: 0.3, clearcoatRoughness: 0.4 });
      const top = faceMat(fronts[0]);
      const bottom = faceMat(backs[1] ?? backs[0]);
      const side = new THREE.MeshPhysicalMaterial({ color: 0xb8bcc4, metalness: 1, roughness: 0.3, bumpMap: edgeTex, bumpScale: 4 });

      const geo = new THREE.CylinderGeometry(2, 2, 0.26, 160, 1);
      const coin = new THREE.Mesh(geo, [side, top, bottom]);
      coin.rotation.x = Math.PI / 2;
      const rimGeo = new THREE.TorusGeometry(1.94, 0.07, 24, 160);
      const rimF = new THREE.Mesh(rimGeo, side);
      rimF.position.z = 0.13;
      const rimB = new THREE.Mesh(rimGeo, side);
      rimB.position.z = -0.13;
      const spin = new THREE.Group();
      spin.add(coin, rimF, rimB);
      const tilt = new THREE.Group();
      tilt.add(spin);
      tilt.rotation.set(0.22, -0.5, 0.05);
      scene.add(tilt);

      const key = new THREE.DirectionalLight(0xffffff, 1.6);
      key.position.set(-3, 4, 5);
      scene.add(key);
      const blue = new THREE.PointLight(0x4361ff, 25, 12);
      blue.position.set(3, -2, 2);
      scene.add(blue);

      // State: p is the coin position (0 = first coin, 1 = second...).
      let p = shared.target;
      let drag = 0;
      let dragTarget = 0;
      let lastShown = -1;
      let raf = 0;
      let visible = true;

      const size = () => {
        const r = host.getBoundingClientRect();
        const w = Math.max(1, r.width);
        const h = Math.max(1, r.height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // Keep the coin inside the frame on tall or narrow stages.
        camera.position.z = w / h < 1 ? 11.5 / (w / h) : 11.5;
        camera.updateProjectionMatrix();
      };

      const render = () => {
        raf = 0;
        p += (shared.target - p) * (still ? 1 : 0.12);
        drag += (dragTarget - drag) * 0.15;
        if (Math.abs(shared.target - p) < 0.0005) p = shared.target;
        const k = Math.round(p);
        const top_ = k % 2 === 0 ? k : k + 1;
        const bot_ = k % 2 === 1 ? k : k + 1;
        const ti = Math.min(top_, coins.length - 1);
        const bi = Math.min(bot_, coins.length - 1);
        if (top.bumpMap !== fronts[ti]) {
          top.bumpMap = top.roughnessMap = fronts[ti];
          top.needsUpdate = true;
        }
        if (bottom.bumpMap !== backs[bi]) {
          bottom.bumpMap = bottom.roughnessMap = backs[bi];
          bottom.needsUpdate = true;
        }
        spin.rotation.y = p * Math.PI + drag;
        renderer.render(scene, camera);
        const shown = Math.min(coins.length - 1, Math.max(0, Math.round(p)));
        if (shown !== lastShown) {
          lastShown = shown;
          setIdx(shown);
        }
        const moving = Math.abs(shared.target - p) > 0.0005 || Math.abs(dragTarget - drag) > 0.001;
        if (moving && visible) raf = requestAnimationFrame(render);
      };
      const kick = () => {
        if (!raf && visible) raf = requestAnimationFrame(render);
      };
      shared.kick = kick;

      size();
      render();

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

      // Drag to spin, then it settles back.
      let startX = 0;
      let dragging = false;
      const down = (e: PointerEvent) => {
        dragging = true;
        startX = e.clientX;
        canvas.setPointerCapture(e.pointerId);
      };
      const move = (e: PointerEvent) => {
        if (!dragging) return;
        dragTarget = (e.clientX - startX) * 0.012;
        kick();
      };
      const up = () => {
        dragging = false;
        dragTarget = 0;
        kick();
      };
      canvas.addEventListener("pointerdown", down);
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerup", up);
      canvas.addEventListener("pointercancel", up);

      cleanups.push(() => {
        cancelAnimationFrame(raf);
        shared.kick = () => {};
        ro.disconnect();
        io.disconnect();
        canvas.removeEventListener("pointerdown", down);
        canvas.removeEventListener("pointermove", move);
        canvas.removeEventListener("pointerup", up);
        canvas.removeEventListener("pointercancel", up);
        [...fronts, ...backs, edgeTex, envTex].forEach((t) => t.dispose());
        [top, bottom, side].forEach((m) => m.dispose());
        geo.dispose();
        rimGeo.dispose();
        pmrem.dispose();
        renderer.dispose();
        canvas.remove();
      });
    })();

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
          <p className="ch mono">
            Proof · <b>{n} / {total}</b>
          </p>
          <h2 id="proof-title">
            Minted,
            <br />
            not claimed.
          </h2>
        </div>
        <div className="now" aria-live="polite">
          <p className="k mono">
            {n} · {c.kicker}
          </p>
          <h3>{c.title}</h3>
          <p>{c.body}</p>
        </div>
        <ol onKeyDown={onKey}>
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
