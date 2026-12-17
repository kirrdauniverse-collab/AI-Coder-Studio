import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* A TypeScript-buildellenőrzés visszakapcsolva (2026-11-13): az app
   * forrása (src/) típushelyes — a nem-app példák/készségek a tsconfig
   * exclude-ben vannak. A sikeres build most valóban típushelyes appot jelent. */
  reactStrictMode: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
