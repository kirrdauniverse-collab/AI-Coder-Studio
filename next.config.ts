import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* A TypeScript-buildellenőrzés visszakapcsolva (2026-11-13): az app
   * forrása (src/) típushelyes — a nem-app példák/készségek a tsconfig
   * exclude-ben vannak. A sikeres build most valóban típushelyes appot jelent. */
  reactStrictMode: false,
};

export default nextConfig;
