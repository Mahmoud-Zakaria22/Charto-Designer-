import type { NextConfig } from "next";

export function buildContentSecurityPolicy(isDevelopment: boolean) {
  const developmentScriptSources = isDevelopment ? " 'unsafe-eval'" : "";
  const developmentConnectionSources = isDevelopment ? " ws: wss:" : "";

  return (
    "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; " +
    "form-action 'self'; img-src 'self' data: blob:; " +
    "font-src 'self' data:; style-src 'self' 'unsafe-inline'; " +
    `script-src 'self' 'unsafe-inline'${developmentScriptSources}; ` +
    `connect-src 'self'${developmentConnectionSources}`
  );
}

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
  async headers() {
    return [
      {
        headers: [
          {
            key: "Content-Security-Policy",
            value: buildContentSecurityPolicy(
              process.env.NODE_ENV === "development",
            ),
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
        source: "/(.*)",
      },
    ];
  },
};

export default nextConfig;
