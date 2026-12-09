import { person } from "@/lib/content";
import { SITE } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  const body = [
    "/* TEAM */",
    `Developer: ${person.name}`,
    `Site: ${SITE}`,
    `GitHub: ${person.github}`,
    `From: ${person.place}`,
    "",
    "/* SITE */",
    "Standards: HTML, CSS, TypeScript",
    "Components: Next.js, React, GSAP, Lenis, three.js",
    "Fonts: Geist, Geist Mono",
    "Language: English (British)",
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
