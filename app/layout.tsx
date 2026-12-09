import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aditya Wagh · Software developer",
  description:
    "Aditya Wagh builds desktop apps, web products and AI tools: Notchly, FitOS, PeerLock, Movement and AskMyDocs. Open to SDE roles and internships.",
  metadataBase: new URL("https://dragadi.art"),
  openGraph: {
    title: "Aditya Wagh · Software developer",
    description: "Desktop apps, web products and AI tools, with the code and the hard parts behind each one.",
    type: "website",
  },
  robots: { index: true, follow: true },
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
