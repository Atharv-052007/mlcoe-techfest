import SmoothScroll from "@/components/SmoothScroll";
import type { Metadata, Viewport } from "next";
import { Anton, Inter } from "next/font/google";
import "./globals.css";
import "./eclipse.css";
import "./festival.css";

import GoogleTagManager from "@/components/GoogleTagManager";
import { site } from "@/lib/site";

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: `${site.festName} ${site.edition} | ${site.college}`,
  description: `${site.festName} ${site.edition} — ${site.durationLabel}. ${site.heroLine}`,
};

export const viewport: Viewport = {
  themeColor: "#0c0819",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anton.variable} ${inter.variable} antialiased`}>
      <body className="min-h-screen bg-paper font-sans text-ink">
        <SmoothScroll>{children}</SmoothScroll>
        <GoogleTagManager />
      </body>
    </html>
  );
}
