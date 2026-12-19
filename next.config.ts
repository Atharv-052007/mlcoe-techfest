import type { NextConfig } from "next";

const staticMediaHeaders = [
  {
    key: "Cache-Control",
    value: "public, max-age=31536000, immutable",
  },
];

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  compress: true,
  reactStrictMode: true,
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    optimizePackageImports: ["three", "gsap", "lenis"],
  },
  async headers() {
    return [
      {
        source: "/:path*.webp",
        headers: staticMediaHeaders,
      },
      {
        source: "/:path*.svg",
        headers: staticMediaHeaders,
      },
      {
        source: "/:path*.ics",
        headers: staticMediaHeaders,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;



