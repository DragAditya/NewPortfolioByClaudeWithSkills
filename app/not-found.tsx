import type { Metadata } from "next";
import NotFoundField from "@/components/NotFoundField";

export const metadata: Metadata = {
  title: "Page not found · Aditya Wagh",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="nf">
      <NotFoundField />
      <div className="nf-copy">
        <p className="mono nf-k">
          <span className="dotmark" aria-hidden="true" /> Error 404
        </p>
        <h1>This page doesn&apos;t exist.</h1>
        <p className="nf-p">The link may be old or mistyped. Everything I&apos;ve built is on the main page.</p>
        <div className="nf-links">
          <a className="pill" href="/">
            Back to the portfolio <span aria-hidden="true">↗</span>
          </a>
          <a className="mono" href="/#work">Work</a>
          <a className="mono" href="/#proof">Proof</a>
          <a className="mono" href="/#contact">Contact</a>
        </div>
      </div>
    </main>
  );
}
