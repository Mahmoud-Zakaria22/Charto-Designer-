import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.CHARTO_VISUAL_TEST === "1"
    ? {}
    : { output: "standalone" as const }),
  devIndicators: false,
  experimental: {
    serverActions: {
      bodySizeLimit: "3mb",
    },
  },
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
