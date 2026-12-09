import { coins, moreProjects, person, projects, stack } from "@/lib/content";

// One place for the site's public address. Set NEXT_PUBLIC_SITE_URL when the
// domain changes; every canonical link, sitemap and preview card follows it.
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://dragadi.is-a.dev").replace(/\/$/, "");

export const DESCRIPTION =
  "Aditya Wagh is a software developer from Jalgaon, India, open to SDE roles and internships. He builds desktop apps, real-time tools and full-stack products: Notchly, FitOS, PeerLock, Movement and AskMyDocs.";

const repo = (links: { label: string; href: string }[]) => links.find((l) => l.label === "GitHub")?.href;
const live = (links: { label: string; href: string }[]) => links.find((l) => l.label !== "GitHub")?.href;

/** Structured data search engines and AI assistants read to understand the page. */
export function jsonLd() {
  const personNode = {
    "@type": "Person",
    "@id": `${SITE}/#person`,
    name: person.name,
    url: `${SITE}/`,
    jobTitle: person.role,
    email: `mailto:${person.email}`,
    address: { "@type": "PostalAddress", addressLocality: "Jalgaon", addressRegion: "Maharashtra", addressCountry: "IN" },
    sameAs: [person.github, person.linkedin],
    alumniOf: [
      { "@type": "CollegeOrUniversity", name: "Pratap College (Autonomous), Jalgaon" },
      { "@type": "CollegeOrUniversity", name: "RCPET's Institute of Management Research and Development, Shirpur" },
    ],
    knowsAbout: stack.flatMap((s) => s.v.split(", ")),
    award: coins.slice(0, 3).map((c) => c.title),
  };
  const works = projects.map((p) => ({
    "@type": "SoftwareSourceCode",
    name: p.name,
    description: p.line,
    codeRepository: repo(p.links),
    url: live(p.links),
    programmingLanguage: p.stack,
    author: { "@id": `${SITE}/#person` },
  }));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE}/#website`,
        url: `${SITE}/`,
        name: `${person.name} · ${person.role}`,
        inLanguage: "en-GB",
      },
      {
        "@type": "ProfilePage",
        "@id": `${SITE}/#page`,
        url: `${SITE}/`,
        name: `${person.name} · ${person.role}`,
        description: DESCRIPTION,
        isPartOf: { "@id": `${SITE}/#website` },
        mainEntity: { "@id": `${SITE}/#person` },
        hasPart: works,
      },
      personNode,
    ],
  };
}

/** A plain-text profile for AI assistants (the llms.txt convention). */
export function llmsTxt() {
  const lines: string[] = [];
  lines.push(`# ${person.name}`, "");
  lines.push(`> ${DESCRIPTION}`, "");
  lines.push(`- Role: ${person.role}`);
  lines.push(`- Based in: ${person.place}, ${person.timezone}`);
  lines.push(`- Status: ${person.status}`);
  lines.push(`- Email: ${person.email}`);
  lines.push(`- GitHub: ${person.github}`);
  lines.push(`- LinkedIn: ${person.linkedin}`);
  lines.push(`- Résumé (PDF): ${SITE}${person.resume}`);
  lines.push(`- Portfolio: ${SITE}/`, "");
  lines.push("## Headline projects", "");
  for (const p of projects) {
    lines.push(`### ${p.name} (${p.kind})`, "");
    lines.push(p.line);
    lines.push(`${p.idea} ${p.ideaMuted}`);
    lines.push(`- Stack: ${p.stack.join(", ")}`);
    for (const f of p.facts) lines.push(`- ${f.k}: ${f.v}`);
    lines.push(`- The hard part: ${p.hard}`);
    for (const l of p.links) lines.push(`- ${l.label}: ${l.href}`);
    lines.push("");
  }
  lines.push("## Other projects", "");
  for (const m of moreProjects) lines.push(`- [${m.name}](${m.href}): ${m.what}`);
  lines.push("", "## Achievements and education", "");
  for (const c of coins) lines.push(`- ${c.title}. ${c.body}`);
  lines.push("", "## Skills", "");
  for (const s of stack) lines.push(`- ${s.k}: ${s.v}`);
  lines.push("");
  return lines.join("\n");
}
