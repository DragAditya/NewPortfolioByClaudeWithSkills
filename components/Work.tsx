"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects, type Panel, type Project } from "@/lib/content";
import { finePointer, reducedMotion } from "@/lib/motion";
import { glideTo } from "@/lib/scroll";
import { settleOnSteps } from "@/lib/snap";
import { MovementDiagram, PeerLockDiagram } from "./Diagram";

gsap.registerPlugin(ScrollTrigger);

function PanelBody({ panel }: { panel: Panel }) {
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
  if (panel.kind === "image") return `panel ${panel.tone ?? ""} ${panel.fit === "contain" ? "contain" : ""}`;
  if (panel.kind === "diagram") return "panel diagram";
  return "panel note";
}

function ProjectSlide({ p, i }: { p: Project; i: number }) {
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
          <PanelBody panel={p.panelTwo.panel} />
        </figure>
        <figure className={panelClass(p.panelThree.panel)} data-panel>
          <figcaption className="lab">
            <b>03</b>
            {p.panelThree.label}
          </figcaption>
          <PanelBody panel={p.panelThree.panel} />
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
    media: reveal?.querySelector("img, svg") ?? null,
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

export default function Work() {
  const root = useRef<HTMLDivElement>(null);
  const goto = useRef<(i: number) => void>(() => {});

  useEffect(() => {
    const el = root.current;
    if (!el || reducedMotion()) return;
    const mm = gsap.matchMedia();
    const slides = gsap.utils.toArray<HTMLElement>("[data-proj]", el);
    const all = slides.map(parts);
    const resetTyped = () => all.forEach((p) => p.typed && (p.typed.textContent = p.full));

    // Wide screens: one pinned section, scrolling swaps the project in place.
    mm.add("(min-width: 1101px)", () => {
      el.classList.add("pinned");
      const N = all.length;
      const LEAD = 0.25;
      const total = LEAD * 2 + (N - 1);
      const fills = gsap.utils.toArray<HTMLElement>(".wprog b", el);
      const buttons = gsap.utils.toArray<HTMLElement>(".wprog button", el);
      let current = 0;

      gsap.set(slides.slice(1), { autoAlpha: 0 });

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: `+=${(N - 1) * 115}%`,
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const t = self.progress * total - LEAD;
            fills.forEach((f, k) => gsap.set(f, { scaleX: gsap.utils.clamp(0, 1, t - k + 1) }));
            const now = gsap.utils.clamp(0, N - 1, Math.round(t));
            if (now !== current) {
              buttons[current]?.removeAttribute("aria-current");
              current = now;
            }
            buttons[current]?.setAttribute("aria-current", "true");
          },
        },
      });
      tl.to({}, { duration: total }, 0);

      for (let k = 0; k < N - 1; k++) {
        const a = all[k];
        const b = all[k + 1];
        const settled = LEAD + k;
        const t = settled + 0.28;
        const t2 = t + 0.26;

        // While a project is on screen, its main image drifts in slowly.
        if (a.media) tl.fromTo(a.media, { scale: 1.06 }, { scale: 1, duration: 0.3, ease: "none" }, settled - 0.02);

        // Out: the title rolls up, the panels lift away one after another.
        tl.to(a.chars, { yPercent: -115, stagger: 0.012, duration: 0.3, ease: "power3.in" }, t)
          .to(a.head, { y: -26, autoAlpha: 0, duration: 0.24, ease: "power2.in" }, t)
          .to(a.caption, { y: -18, autoAlpha: 0, duration: 0.18, ease: "power2.in" }, t)
          .to(a.panels, { y: -110, rotateX: 12, scale: 0.94, autoAlpha: 0, stagger: 0.05, duration: 0.36, ease: "power2.in", transformPerspective: 1200, transformOrigin: "50% 100%" }, t + 0.02)
          .set(a.slide, { autoAlpha: 0 }, t2 + 0.2);

        // In: the next title rolls up from below, the panels assemble.
        tl.set(b.slide, { autoAlpha: 1 }, t)
          .fromTo(b.chars, { yPercent: 115 }, { yPercent: 0, stagger: 0.014, duration: 0.36 }, t2)
          .fromTo(b.head, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.3 }, t2 + 0.08)
          .fromTo(b.panels[0], { y: 140, rotateX: -10, autoAlpha: 0, transformPerspective: 1200 }, { y: 0, rotateX: 0, autoAlpha: 1, duration: 0.4 }, t2 + 0.02)
          .fromTo(b.reveal, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.42, ease: "power3.inOut" }, t2 + 0.06);
        if (b.media) tl.fromTo(b.media, { scale: 1.3 }, { scale: 1.06, duration: 0.5, ease: "power2.out" }, t2 + 0.06);
        tl.fromTo(b.panels[2], { y: 180, rotateX: -12, autoAlpha: 0, transformPerspective: 1200 }, { y: 0, rotateX: 0, autoAlpha: 1, duration: 0.42 }, t2 + 0.14)
          .fromTo(b.caption, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.12 }, t2 + 0.36);
        typeOn(tl, b, t2 + 0.4, settled + 1 - (t2 + 0.4));
      }

      const st = tl.scrollTrigger!;
      const posOf = (i: number) => st.start + ((LEAD + i) / total) * (st.end - st.start);
      goto.current = (i: number) => glideTo(posOf(i) + 1, 1.2);

      // Settle on the nearest project once scrolling stops, so a project is
      // never left half-assembled.
      const unsnap = settleOnSteps(
        st,
        all.map((_, i) => (LEAD + i) / total),
      );

      // The whole stage leans a little toward the pointer, and the images
      // shift inside their frames for depth.
      const offs: Array<() => void> = [];
      if (finePointer()) {
        const stageEl = el.querySelector<HTMLElement>(".slides")!;
        gsap.set(stageEl, { transformPerspective: 1800 });
        const rx = gsap.quickTo(stageEl, "rotationX", { duration: 0.9, ease: "power3.out" });
        const ry = gsap.quickTo(stageEl, "rotationY", { duration: 0.9, ease: "power3.out" });
        const imgs = gsap.utils.toArray<HTMLElement>(".panel img", el);
        const ix = imgs.map((im) => gsap.quickTo(im, "x", { duration: 1.1, ease: "power3.out" }));
        const iy = imgs.map((im) => gsap.quickTo(im, "y", { duration: 1.1, ease: "power3.out" }));
        const move = (e: PointerEvent) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          rx(-ny * 3);
          ry(nx * 4);
          ix.forEach((f) => f(-nx * 14));
          iy.forEach((f) => f(-ny * 10));
        };
        const leave = () => {
          rx(0);
          ry(0);
          ix.forEach((f) => f(0));
          iy.forEach((f) => f(0));
        };
        el.addEventListener("pointermove", move, { passive: true });
        el.addEventListener("pointerleave", leave);
        offs.push(() => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
        });
      }

      return () => {
        unsnap();
        offs.forEach((f) => f());
        el.classList.remove("pinned");
        goto.current = () => {};
        resetTyped();
      };
    });

    // Narrow screens: projects stack, and each one assembles as it arrives.
    mm.add("(max-width: 1100px)", () => {
      all.forEach((p) => {
        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          scrollTrigger: { trigger: p.slide, start: "top 78%", toggleActions: "play none none reverse" },
        });
        tl.from(p.chars, { yPercent: 115, stagger: 0.025, duration: 0.7 }, 0)
          .from(p.head, { y: 20, autoAlpha: 0, duration: 0.6 }, 0.15)
          .from(p.panels, { y: 60, autoAlpha: 0, stagger: 0.12, duration: 0.8 }, 0.2);
        if (p.reveal) tl.fromTo(p.reveal, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "power3.inOut" }, 0.3);
        tl.from(p.caption, { y: 16, autoAlpha: 0, duration: 0.5 }, 0.7);
        typeOn(tl, p, 0.8, 1.4);
      });
      return resetTyped;
    });

    return () => mm.revert();
  }, []);

  return (
    <section id="work" aria-labelledby="work-title">
      <div className="work-intro">
        <h2 id="work-title" data-split>
          Selected work
        </h2>
        <p data-rise>Five things I built, each with the real screens, the stack, and the part that was hardest to get right. Scroll to move through them.</p>
      </div>
      <div className="works" ref={root}>
        <div className="slides">
          {projects.map((p, i) => (
            <ProjectSlide key={p.slug} p={p} i={i} />
          ))}
        </div>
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
    </section>
  );
}
