"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects, type Panel, type Project, type RealShot } from "@/lib/content";
import { finePointer, lowPower, reducedMotion } from "@/lib/motion";
import { getLenis, glideTo } from "@/lib/scroll";
import { MovementDiagram, PeerLockDiagram } from "./Diagram";
import { drawings } from "./Drawings";

type Open = (shot: RealShot, label: string) => void;

gsap.registerPlugin(ScrollTrigger);

function PanelBody({ panel, label, open }: { panel: Panel; label: string; open: Open }) {
  if (panel.kind === "drawing") {
    const Drawing = drawings[panel.drawing];
    return (
      <>
        <div className="draw" data-media>
          <Drawing />
        </div>
        <button type="button" className="real mono" onClick={() => open(panel.real, label)} data-cursor="See the real screen">
          <span aria-hidden="true">◎</span> Real screen
        </button>
      </>
    );
  }
  if (panel.kind === "image") {
    return (
      <img
        src={panel.src}
        alt={panel.alt}
        width={panel.width}
        height={panel.height}
        loading="lazy"
        decoding="async"
        style={{ objectFit: panel.fit ?? "cover", objectPosition: panel.position ?? "center" }}
      />
    );
  }
  if (panel.kind === "diagram") return panel.diagram === "peerlock" ? <PeerLockDiagram /> : <MovementDiagram />;
  return (
    <>
      <h4>{panel.title}</h4>
      <dl>
        {panel.lines.map((l) => (
          <div key={l.k}>
            <dt>{l.k}</dt>
            <dd>{l.v}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function panelClass(panel: Panel) {
  if (panel.kind === "drawing") return "panel drawing";
  if (panel.kind === "image") return `panel ${panel.tone ?? ""} ${panel.fit === "contain" ? "contain" : ""}`;
  if (panel.kind === "diagram") return "panel diagram";
  return "panel note";
}

function ProjectSlide({ p, i, open }: { p: Project; i: number; open: Open }) {
  const n = String(i + 1).padStart(2, "0");
  const total = String(projects.length).padStart(2, "0");
  return (
    <article className="proj" aria-labelledby={`${p.slug}-title`} data-proj>
      <header className="proj-head">
        <div>
          <h3 id={`${p.slug}-title`} aria-label={p.name}>
            <span className="line" aria-hidden="true">
              {[...p.name].map((c, k) => (
                <span className="ch" key={k}>
                  {c === " " ? " " : c}
                </span>
              ))}
            </span>
          </h3>
          <p className="sub" data-head>
            {p.line}
          </p>
        </div>
        <div className="meta" data-head>
          <p className="mono">
            <b>{n}</b> / {total} · {p.kind}
            <br />
            {p.stack.join(" · ")}
          </p>
          <div className="links">
            {p.links.map((l) => (
              <a key={l.href} className="ulink" href={l.href} target="_blank" rel="noopener noreferrer" data-cursor={`Open ${p.name} ↗`}>
                {l.label} <span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
        </div>
      </header>

      <div className="stage" style={{ gridTemplateColumns: p.columns }}>
        <div className="panel idea" data-panel>
          <span className="lab">
            <b>01</b>The idea
          </span>
          <p className="big">
            {p.idea} <span>{p.ideaMuted}</span>
          </p>
          <ul>
            {p.facts.map((f) => (
              <li key={f.k}>
                {f.k}
                <i>{f.v}</i>
              </li>
            ))}
          </ul>
        </div>
        <figure className={panelClass(p.panelTwo.panel)} data-panel data-reveal>
          <figcaption className="lab">
            <b>02</b>
            {p.panelTwo.label}
          </figcaption>
          <PanelBody panel={p.panelTwo.panel} label={`${p.name}: ${p.panelTwo.label}`} open={open} />
        </figure>
        <figure className={panelClass(p.panelThree.panel)} data-panel>
          <figcaption className="lab">
            <b>03</b>
            {p.panelThree.label}
          </figcaption>
          <PanelBody panel={p.panelThree.panel} label={`${p.name}: ${p.panelThree.label}`} open={open} />
        </figure>

        <p className="caption">
          <b>The hard part</b>
          <span className="sr-only">{p.hard}</span>
          <span aria-hidden="true" data-type={p.hard}>
            {p.hard}
          </span>
          <span className="caret" aria-hidden="true" />
        </p>
      </div>
    </article>
  );
}

type Parts = {
  slide: HTMLElement;
  chars: HTMLElement[];
  head: HTMLElement[];
  panels: HTMLElement[];
  reveal: HTMLElement | null;
  media: Element | null;
  caption: HTMLElement | null;
  typed: HTMLElement | null;
  full: string;
};

function parts(slide: HTMLElement): Parts {
  const typed = slide.querySelector<HTMLElement>("[data-type]");
  const reveal = slide.querySelector<HTMLElement>("[data-reveal]");
  return {
    slide,
    chars: gsap.utils.toArray<HTMLElement>(".ch", slide),
    head: gsap.utils.toArray<HTMLElement>("[data-head]", slide),
    panels: gsap.utils.toArray<HTMLElement>("[data-panel]", slide),
    reveal,
    media: reveal?.querySelector("[data-media], img, svg") ?? null,
    caption: slide.querySelector<HTMLElement>(".caption"),
    typed,
    full: typed?.dataset.type ?? "",
  };
}

/** Types the caption out as the timeline passes over it. */
function typeOn(tl: gsap.core.Timeline, p: Parts, at: number, duration: number) {
  if (!p.typed) return;
  const state = { n: 0 };
  tl.fromTo(
    state,
    { n: 0 },
    {
      n: p.full.length,
      duration,
      ease: "none",
      onUpdate: () => {
        if (p.typed) p.typed.textContent = p.full.slice(0, Math.round(state.n));
      },
    },
    at,
  );
}

function Lightbox({ shot, label, onClose }: { shot: RealShot; label: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    getLenis()?.stop();
    closeBtn.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        e.preventDefault();
        closeBtn.current?.focus();
      }
    };
    document.addEventListener("keydown", key);
    if (!reducedMotion() && ref.current) {
      gsap.fromTo(ref.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: "power2.out" });
      gsap.fromTo(ref.current.querySelector("figure"), { y: 40, scale: 0.96 }, { y: 0, scale: 1, duration: 0.6, ease: "expo.out" });
    }
    return () => {
      document.removeEventListener("keydown", key);
      getLenis()?.start();
      back?.focus();
    };
  }, [onClose]);
  return (
    <div className="lightbox" ref={ref} role="dialog" aria-modal="true" aria-label={`Real screenshot: ${label}`} onClick={onClose} data-lenis-prevent>
      <figure onClick={(e) => e.stopPropagation()}>
        <figcaption className="mono">
          <span>Real screenshot · {label}</span>
          <button type="button" ref={closeBtn} onClick={onClose} className="close">
            Close <span aria-hidden="true">✕</span>
          </button>
        </figcaption>
        <img src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} />
      </figure>
    </div>
  );
}

export default function Work() {
  const root = useRef<HTMLDivElement>(null);
  const goto = useRef<(i: number) => void>(() => {});
  const [shot, setShot] = useState<{ shot: RealShot; label: string } | null>(null);
  const open: Open = (s, label) => setShot({ shot: s, label });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const slides = gsap.utils.toArray<HTMLElement>("[data-proj]", el);
    const all = slides.map(parts);
    const resetTyped = () => all.forEach((p) => p.typed && (p.typed.textContent = p.full));
    const setOn = (k: number) => slides.forEach((s, i) => s.classList.toggle("on", i === k));
    if (reducedMotion()) {
      slides.forEach((s) => s.classList.add("on"));
      return;
    }
    const mm = gsap.matchMedia();

    // Wide screens: one pinned stage. One flick of the wheel moves one project.
    mm.add("(min-width: 1101px)", () => {
      el.classList.add("pinned");
      const N = all.length;
      const fills = gsap.utils.toArray<HTMLElement>(".wprog b", el);
      const buttons = gsap.utils.toArray<HTMLElement>(".wprog button", el);
      const counter = el.querySelector<HTMLElement>(".wcount i");
      let current = -1;

      gsap.set(slides.slice(1), { autoAlpha: 0 });
      setOn(0);

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: `+=${(N - 1) * 100}%`,
          pin: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const t = self.progress * (N - 1);
            fills.forEach((f, k) => gsap.set(f, { scaleX: gsap.utils.clamp(0, 1, t - k + 1) }));
            if (counter) gsap.set(counter, { yPercent: (-100 * t) / N });
            const now = gsap.utils.clamp(0, N - 1, Math.round(t));
            if (now !== current) {
              buttons[current]?.removeAttribute("aria-current");
              current = now;
              buttons[current]?.setAttribute("aria-current", "true");
              setOn(current);
            }
          },
        },
      });
      tl.to({}, { duration: N - 1 }, 0);

      for (let k = 0; k < N - 1; k++) {
        const a = all[k];
        const b = all[k + 1];
        const t = k;

        // Out: the title rolls away, the panels sink back and fade.
        tl.to(a.chars, { yPercent: -110, stagger: 0.01, duration: 0.32, ease: "power2.in" }, t)
          .to(a.head, { y: -20, autoAlpha: 0, duration: 0.25, ease: "power2.in" }, t)
          .to(a.caption, { y: -14, autoAlpha: 0, duration: 0.2, ease: "power2.in" }, t)
          .to(a.panels, { yPercent: -8, scale: 0.94, autoAlpha: 0, stagger: 0.04, duration: 0.38, ease: "power2.in", transformOrigin: "50% 0%" }, t + 0.02)
          .set(a.slide, { autoAlpha: 0 }, t + 0.5);

        // In: the next title rolls up, panels open from the bottom edge one after another.
        tl.set(b.slide, { autoAlpha: 1 }, t + 0.16)
          .fromTo(b.chars, { yPercent: 110 }, { yPercent: 0, stagger: 0.012, duration: 0.4, ease: "power3.out" }, t + 0.3)
          .fromTo(b.head, { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.3 }, t + 0.38);
        b.panels.forEach((panel, j) => {
          const inner = panel.querySelector("[data-media], img, svg, .big, h4");
          tl.fromTo(panel, { clipPath: "inset(100% 0% 0% 0% round 3px)", y: 40 }, { clipPath: "inset(0% 0% 0% 0% round 3px)", y: 0, duration: 0.42, ease: "power3.inOut" }, t + 0.2 + j * 0.07);
          if (inner) tl.fromTo(inner, { yPercent: 14, scale: 1.08 }, { yPercent: 0, scale: 1, duration: 0.5, ease: "power3.out" }, t + 0.24 + j * 0.07);
        });
        tl.fromTo(b.caption, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.14 }, t + 0.7);
        typeOn(tl, b, t + 0.72, 0.26);
      }

      const st = tl.scrollTrigger!;
      // Scrolling stays free. The switcher buttons glide to a project.
      goto.current = (i: number) => glideTo(st.start + ((st.end - st.start) * i) / (N - 1), 1.2);

      // The stage leans a little toward the pointer; drawings shift for depth.
      const offs: Array<() => void> = [];
      if (finePointer()) {
        const stageEl = el.querySelector<HTMLElement>(".slides")!;
        gsap.set(stageEl, { transformPerspective: 1800 });
        const rx = gsap.quickTo(stageEl, "rotationX", { duration: 0.9, ease: "power3.out" });
        const ry = gsap.quickTo(stageEl, "rotationY", { duration: 0.9, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          rx(-ny * 3);
          ry(nx * 4);
          el.style.setProperty("--mx", String(nx));
          el.style.setProperty("--my", String(ny));
        };
        const leave = () => {
          rx(0);
          ry(0);
        };
        el.addEventListener("pointermove", move, { passive: true });
        el.addEventListener("pointerleave", leave);
        offs.push(() => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
        });
      }

      return () => {
        offs.forEach((f) => f());
        el.classList.remove("pinned");
        goto.current = () => {};
        resetTyped();
      };
    });

    // Narrow screens: projects stack, and each one assembles as it arrives.
    mm.add("(max-width: 1100px)", () => {
      // A project's looping details (equaliser, progress bars...) only run
      // while it is on screen, so five sets never animate at once.
      const seen = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("on", e.isIntersecting)), { rootMargin: "10% 0px" });
      all.forEach((p) => seen.observe(p.slide));
      // Phones reveal panels with a slide and fade, which the GPU handles on
      // its own; the clip-path wipe repaints every frame.
      const lite = lowPower();
      all.forEach((p) => {
        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          scrollTrigger: {
            trigger: p.slide,
            start: "top 78%",
            toggleActions: "play none none reverse",
          },
        });
        tl.from(p.chars, { yPercent: 115, stagger: 0.025, duration: 0.7 }, 0)
          .from(p.head, { y: 20, autoAlpha: 0, duration: 0.6 }, 0.15);
        // On a phone the panels and the note are stacked far below the title,
        // so each one waits until it is actually on screen to come in.
        const own = (el: HTMLElement) =>
          gsap.timeline({
            defaults: { ease: "power3.out" },
            scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" },
          });
        p.panels.forEach((panel) => {
          const pt = own(panel);
          if (lite) pt.fromTo(panel, { y: 48, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8 });
          else pt.fromTo(panel, { clipPath: "inset(100% 0% 0% 0% round 3px)" }, { clipPath: "inset(0% 0% 0% 0% round 3px)", duration: 0.9, ease: "power3.inOut" });
        });
        if (p.caption) {
          const ct = own(p.caption);
          ct.from(p.caption, { y: 16, autoAlpha: 0, duration: 0.5 }, 0);
          typeOn(ct, p, 0.15, 1.4);
        }
      });
      return () => {
        seen.disconnect();
        resetTyped();
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <section id="work" aria-labelledby="work-title">
      <div className="work-intro">
        <h2 id="work-title" data-split>
          Selected work
        </h2>
        <p data-rise>Five things I built, each with how it works, the stack, and the part that was hardest to get right. Scroll to move through them, or pick one below.</p>
      </div>
      <div className="works" ref={root}>
        <div className="slides">
          {projects.map((p, i) => (
            <ProjectSlide key={p.slug} p={p} i={i} open={open} />
          ))}
        </div>
        <div className="wbar">
          <p className="wcount mono" aria-hidden="true">
            <span>
              <i>
                {projects.map((p, k) => (
                  <b key={p.slug}>{String(k + 1).padStart(2, "0")}</b>
                ))}
              </i>
            </span>
            / {String(projects.length).padStart(2, "0")}
          </p>
          <nav className="wprog" aria-label="Jump to a project">
            {projects.map((p, k) => (
              <button key={p.slug} type="button" onClick={() => goto.current(k)} data-cursor={`Go to ${p.name}`}>
                <span className="n mono">{String(k + 1).padStart(2, "0")}</span>
                <span className="t">{p.name}</span>
                <i aria-hidden="true">
                  <b />
                </i>
              </button>
            ))}
          </nav>
        </div>
      </div>
      {shot && <Lightbox shot={shot.shot} label={shot.label} onClose={() => setShot(null)} />}
    </section>
  );
}
