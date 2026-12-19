import SmoothScroll from "@/components/SmoothScroll";
import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "./eclipse.css";
import "./festival.css";

import GoogleTagManager from "@/components/GoogleTagManager";
import PageTransitionProvider from "@/components/PageTransition";
import { site } from "@/lib/site";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: `${site.festName} ${site.edition} | ${site.college}`,
  description: `${site.festName} ${site.edition}: ${site.durationLabel}. ${site.heroLine}`,
  openGraph: {
    title: `${site.festName} ${site.edition} | ${site.college}`,
    description: `${site.festName} ${site.edition}: ${site.durationLabel}. ${site.heroLine}`,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.festName} ${site.edition} | ${site.college}`,
    description: `${site.festName} ${site.edition}: ${site.durationLabel}. ${site.heroLine}`,
  },
};

export const viewport: Viewport = {
  themeColor: "#0c0819",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${plusJakartaSans.variable} ${jetBrainsMono.variable} antialiased`}>
      <head>
        <link rel="preload" as="image" href="/anime-collage.webp" type="image/webp" fetchPriority="high" />
        <link rel="preload" as="image" href="/goku.webp" type="image/webp" fetchPriority="high" />
      </head>
      <body className="min-h-screen font-sans">
        <svg width="0" height="0" aria-hidden="true" className="absolute">
          <symbol id="crest" viewBox="0 0 48 48">
            <path fill="currentColor" d="M24 1 47 43 30 35 24 22 18 35 1 43ZM24 31 29 41 24 47 19 41Z" />
            <path fill="currentColor" d="M3 9 15 14 10 23ZM45 9 33 14 38 23Z" />
          </symbol>
        </svg>
        <SmoothScroll>
          <PageTransitionProvider>{children}</PageTransitionProvider>
        </SmoothScroll>
        <GoogleTagManager />
      </body>
    </html>
  );
}
