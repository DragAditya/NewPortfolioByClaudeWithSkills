import { moreProjects } from "@/lib/content";
import Background from "@/components/Background";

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

      <Background />
    </section>
  );
}
