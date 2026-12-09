"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { projects, stack } from "@/lib/content";

/* Real dates and grades, straight from the résumé. */
const START = 2022;
const END = 2027;
const degrees = [
  {
    k: "BCA",
    where: "Pratap College (Autonomous), Jalgaon",
    what: "Bachelor of Computer Applications.",
    from: 2022,
    to: 2025,
    cgpa: 8.93,
    note: "",
  },
  {
    k: "MCA",
    where: "RCPET's IMRD, Shirpur",
    what: "Data structures, databases, software engineering and cloud computing.",
    from: 2025,
    to: 2027,
    cgpa: 9.23,
    note: " (first year)",
  },
];

/** Where a tool shows up in the five headline projects, from their own stacks. */
function usedIn(tool: string) {
  const t = tool.toLowerCase();
  return projects
    .filter((p) => p.stack.some((s) => s.toLowerCase() === t || s.toLowerCase().startsWith(t + " ")))
    .map((p) => p.name);
}

function Count({ to, on }: { to: number; on: boolean }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!on) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setV(to);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 1400);
      setV(to * (1 - Math.pow(1 - k, 4)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on, to]);
  return <>{v.toFixed(2)}</>;
}

export default function Background() {
  const root = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState({ edu: false, stack: false });
  const [anim, setAnim] = useState(false);
  const [settled, setSettled] = useState({ edu: false, stack: false });
  const [hot, setHot] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const d = new Date();
    setNow(d.getFullYear() + d.getMonth() / 12);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInView({ edu: true, stack: true });
      return;
    }
    setAnim(true);
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          const k = (e.target as HTMLElement).dataset.part as "edu" | "stack";
          setInView((s) => ({ ...s, [k]: true }));
          // Once the entrance has played, hover should answer straight away.
          window.setTimeout(() => setSettled((s) => ({ ...s, [k]: true })), 2200);
          io.unobserve(e.target);
        }),
      { rootMargin: "0px 0px -12% 0px" },
    );
    root.current?.querySelectorAll("[data-part]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const hotUse = useMemo(() => (hot ? usedIn(hot) : []), [hot]);
  const pct = (y: number) => ((y - START) / (END - START)) * 100;
  const nowPct = now === null ? null : Math.min(100, Math.max(0, pct(now)));
  let chip = 0;

  return (
    <div ref={root} className={`bgx${anim ? " anim" : ""}`}>
      <p className="label mono">Education</p>
      <div className={`body edu2${inView.edu ? " in" : ""}${settled.edu ? " done" : ""}`} data-part="edu">
        <div className="track" aria-hidden="true">
          <div className="rule" />
          {Array.from({ length: END - START + 1 }, (_, i) => START + i).map((y) => (
            <span key={y} className="yr mono" style={{ left: `${pct(y)}%` }}>
              {y}
            </span>
          ))}
          {degrees.map((d, i) => (
            <span
              key={d.k}
              className={`seg s${i}`}
              style={{ left: `${pct(d.from)}%`, width: `${pct(d.to) - pct(d.from)}%` }}
            >
              <b className="mono">{d.k}</b>
            </span>
          ))}
          {nowPct !== null && (
            <span className="now" style={{ left: `${nowPct}%` }}>
              <i />
              <em className="mono">now</em>
            </span>
          )}
        </div>
        <div className="cards">
          {[...degrees].reverse().map((d, i) => (
            <article key={d.k} className="card" style={{ ["--i" as string]: i }}>
              <header>
                <strong>{d.k}</strong>
                <span className="mono">
                  {d.from} – {d.to}
                </span>
              </header>
              <p className="where">{d.where}</p>
              <p className="what">{d.what}</p>
              <div className="meter">
                <div className="num">
                  <span className="big">
                    <Count to={d.cgpa} on={inView.edu} />
                  </span>
                  <span className="mono">CGPA / 10{d.note}</span>
                </div>
                <div className="bar" aria-hidden="true">
                  <i style={{ ["--w" as string]: d.cgpa / 10 }} />
                  {Array.from({ length: 9 }, (_, t) => (
                    <b key={t} style={{ left: `${(t + 1) * 10}%` }} />
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <p className="label mono">What I work with</p>
      <div className={`body stack2${inView.stack ? " in" : ""}${settled.stack ? " done" : ""}`} data-part="stack">
        <dl>
          {stack.map((g, gi) => (
            <div key={g.k} className="grp" style={{ ["--g" as string]: gi }}>
              <dt className="mono">
                <span>{String(gi + 1).padStart(2, "0")}</span>
                {g.k}
              </dt>
              <dd>
                {g.v.split(", ").map((t) => {
                  const n = usedIn(t).length;
                  const i = chip++;
                  return (
                    <button
                      key={t}
                      type="button"
                      className={`chip${hot === t ? " hot" : ""}${n ? " used" : ""}`}
                      style={{ ["--c" as string]: i }}
                      onPointerEnter={() => setHot(t)}
                      onPointerLeave={() => setHot((h) => (h === t ? null : h))}
                      onFocus={() => setHot(t)}
                      onBlur={() => setHot((h) => (h === t ? null : h))}
                      aria-describedby="stack-note"
                    >
                      {t}
                      {n > 0 && <sup className="mono">{n}</sup>}
                    </button>
                  );
                })}
              </dd>
            </div>
          ))}
        </dl>
        <p id="stack-note" className="note mono" aria-live="polite">
          {hot ? (
            hotUse.length ? (
              <>
                <span className="k">{hot}</span> used in{" "}
                {hotUse.map((p, i) => (
                  <span key={p} className="p">
                    {p}
                    {i < hotUse.length - 1 ? ", " : ""}
                  </span>
                ))}
              </>
            ) : (
              <>
                <span className="k">{hot}</span> isn&apos;t in the five projects above, I use it elsewhere
              </>
            )
          ) : (
            <>Hover a tool to see which of the projects above use it. The small number counts them.</>
          )}
        </p>
      </div>
    </div>
  );
}
