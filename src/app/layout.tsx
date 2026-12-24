import SmoothScroll from "@/components/SmoothScroll";
import Sakura from "@/components/Sakura";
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

const backgrounds = [
  { media: "(width <= 1100px) and (orientation: portrait)", file: "/anime-collage-mobile.webp" },
  { media: "(width <= 1100px) and (orientation: landscape), (1100px < width < 2200px) and (resolution < 1.5dppx)", file: "/anime-collage-desktop.webp" },
  { media: "(width >= 2200px), (width > 1100px) and (resolution >= 1.5dppx)", file: "/anime-collage-4k.webp" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${plusJakartaSans.variable} ${jetBrainsMono.variable} antialiased`}>
      <head>
        <style>{backgrounds.map(({ media, file }) =>
          `@media ${media}{:root{--festival-art:url(${file})}}`
        ).join("")}</style>
        {backgrounds.map(({ media, file }) => (
          <link key={file} rel="preload" as="image" href={file} media={media} type="image/webp" fetchPriority="high" />
        ))}
      </head>
      <body className="min-h-screen font-sans">
        <svg width="0" height="0" aria-hidden="true" className="absolute">
          <symbol id="crest" viewBox="0 0 48 48">
            <image href="/mes-crest.png" width="48" height="48" />
          </symbol>
        </svg>
        <SmoothScroll>
          <PageTransitionProvider>{children}</PageTransitionProvider>
        </SmoothScroll>
        <Sakura />
        <GoogleTagManager />
      </body>
    </html>
  );
}
