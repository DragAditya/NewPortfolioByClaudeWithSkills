import { moreProjects, stack } from "@/lib/content";

export default function More() {
  return (
    <section className="more" aria-labelledby="more-title">
      <h2 id="more-title" data-split>
        Also built
      </h2>

      <p className="label mono" data-rise>Smaller projects</p>
      <div className="body">
        <ul className="olist" data-stagger>
          {moreProjects.map((p, i) => (
            <li key={p.name}>
              <a href={p.href} target="_blank" rel="noopener noreferrer" data-cursor="Open ↗">
                <i className="n mono" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </i>
                <strong>
                  <span>{p.name}</span>
                </strong>
                <span>{p.what}</span>
                <em aria-hidden="true">↗</em>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <p className="label mono" data-rise>Education</p>
      <div className="body edu" data-stagger>
        <div>
          <strong>MCA</strong>
          <span>RCPET&apos;s IMRD, Shirpur. Data structures, databases, software engineering and cloud computing.</span>
          <span className="mono">2025 – 2027 · CGPA 9.23 (first year)</span>
        </div>
        <div>
          <strong>BCA</strong>
          <span>Pratap College (Autonomous), Jalgaon.</span>
          <span className="mono">2022 – 2025 · CGPA 8.93</span>
        </div>
      </div>

      <p className="label mono" data-rise>What I work with</p>
      <dl className="body stack" data-stagger>
        {stack.map((s) => (
          <div key={s.k}>
            <dt>{s.k}</dt>
            <dd>
              {s.v.split(", ").map((t, i, all) => (
                <span key={t} className="tk">
                  <span>{t}</span>
                  {i < all.length - 1 ? ", " : ""}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
