"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects, type Panel, type Project } from "@/lib/content";
import { reducedMotion, wideLayout } from "@/lib/motion";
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

function ProjectScreen({ p, i }: { p: Project; i: number }) {
  const n = String(i + 1).padStart(2, "0");
  const total = String(projects.length).padStart(2, "0");
  return (
    <article className="proj" aria-labelledby={`${p.slug}-title`} data-proj>
      <header className="proj-head">
        <div>
          <h3 id={`${p.slug}-title`}>{p.name}</h3>
          <p className="sub">{p.line}</p>
        </div>
        <p className="meta mono">
          <b>{n}</b> / {total} · {p.kind}
          <br />
          {p.stack.slice(0, 2).join(" · ")}
          <br />
          {p.stack.slice(2).join(" · ")}
        </p>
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

      <footer className="proj-foot">
        <div className="prog" aria-hidden="true">
          01
          {projects.map((q, k) => (
            <s key={q.slug} className={k < i ? "done" : k === i ? "now" : ""} />
          ))}
          {total}
        </div>
        <div className="links">
          {p.links.map((l) => (
            <a key={l.href} className="ulink" href={l.href} target="_blank" rel="noopener noreferrer" data-cursor={`Open ${p.name} ↗`}>
              {l.label} <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </footer>
    </article>
  );
}

export default function Work() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || reducedMotion()) return;
    const mm = gsap.matchMedia();

    mm.add("(min-width: 1101px)", () => {
      if (!wideLayout()) return;
      const screens = gsap.utils.toArray<HTMLElement>("[data-proj]", el);
      screens.forEach((screen) => {
        const panels = screen.querySelectorAll<HTMLElement>("[data-panel]");
        const reveal = screen.querySelector<HTMLElement>("[data-reveal]");
        const typed = screen.querySelector<HTMLElement>("[data-type]");
        const caption = screen.querySelector<HTMLElement>(".caption");
        const head = screen.querySelector<HTMLElement>(".proj-head");
        const full = typed?.dataset.type ?? "";
        const state = { chars: 0 };

        // The screen holds still for a while; the panels assemble as it arrives.
        ScrollTrigger.create({ trigger: screen, start: "top top", end: "+=90%", pin: true, anticipatePin: 1 });
        const tl = gsap.timeline({
          defaults: { ease: "power2.out" },
          scrollTrigger: { trigger: screen, start: "top 75%", end: "top -70%", scrub: 0.6 },
        });
        tl.from(head, { y: 40, opacity: 0, duration: 0.4 }, 0)
          .from(panels[0], { y: 70, opacity: 0, duration: 0.5 }, 0.1)
          .fromTo(reveal, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: "power3.inOut" }, 0.2)
          .from(reveal?.querySelector("img, svg") ?? [], { scale: 1.12, duration: 1.1, ease: "power2.out" }, 0.2)
          .from(panels[2], { y: 90, opacity: 0, duration: 0.5 }, 0.45)
          .from(caption, { y: 20, opacity: 0, duration: 0.25 }, 0.8)
          .to(
            state,
            {
              chars: full.length,
              duration: 0.9,
              ease: "none",
              onUpdate: () => {
                if (typed) typed.textContent = full.slice(0, Math.round(state.chars));
              },
            },
            0.9,
          );
      });
      return () => {
        el.querySelectorAll<HTMLElement>("[data-type]").forEach((t) => (t.textContent = t.dataset.type ?? ""));
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <section id="work" ref={root} aria-labelledby="work-title">
      <div className="work-intro">
        <h2 id="work-title">Selected work</h2>
        <p>Five things I built, each with the real screens, the stack, and the part that was hardest to get right.</p>
      </div>
      {projects.map((p, i) => (
        <ProjectScreen key={p.slug} p={p} i={i} />
      ))}
    </section>
  );
}
