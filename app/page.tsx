import Chrome from "@/components/Chrome";
import Contact from "@/components/Contact";
import Hero from "@/components/Hero";
import More from "@/components/More";
import Proof from "@/components/Proof";
import Reveals from "@/components/Reveals";
import Sheets from "@/components/Sheets";
import SmoothScroll from "@/components/SmoothScroll";
import Work from "@/components/Work";
import { jsonLd } from "@/lib/seo";

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        // Built at compile time from lib/content.ts; contains no user input.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()).replace(/</g, "\\u003c") }}
      />
      <SmoothScroll />
      <Chrome />
      <main>
        <Hero />
        <Work />
        <Proof />
        <More />
        <Contact />
      </main>
      <Sheets />
      <Reveals />
    </>
  );
}
