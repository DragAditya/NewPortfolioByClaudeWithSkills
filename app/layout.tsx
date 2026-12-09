import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { DESCRIPTION, SITE } from "@/lib/seo";

const TITLE = "Aditya Wagh · Software developer";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Aditya Wagh",
  authors: [{ name: "Aditya Wagh", url: SITE }],
  creator: "Aditya Wagh",
  category: "technology",
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    url: "/",
    siteName: "Aditya Wagh",
    locale: "en_GB",
    title: TITLE,
    description: "Desktop apps, real-time tools and full-stack products, with the code and the hard parts behind each one. Open to SDE roles and internships.",
    firstName: "Aditya",
    lastName: "Wagh",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "ADITYA written in glowing source code, with the line: I build desktop apps, real-time tools and full-stack products." }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: "Desktop apps, real-time tools and full-stack products. Open to SDE roles and internships.",
    images: ["/og.png"],
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
};

export const viewport: Viewport = {
  themeColor: "#0E0E10",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
