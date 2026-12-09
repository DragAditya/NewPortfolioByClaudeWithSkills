import Chrome from "@/components/Chrome";
import Contact from "@/components/Contact";
import Hero from "@/components/Hero";
import More from "@/components/More";
import Proof from "@/components/Proof";
import Reveals from "@/components/Reveals";
import Sheets from "@/components/Sheets";
import SmoothScroll from "@/components/SmoothScroll";
import Work from "@/components/Work";

export default function Page() {
  return (
    <>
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
