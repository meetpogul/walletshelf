import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import path from "path";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

// Error reports may only go to the address the key names.
const sentryOrigin = process.env.NEXT_PUBLIC_SENTRY_DSN
  ? new URL(process.env.NEXT_PUBLIC_SENTRY_DSN).origin
  : "";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-XSS-Protection", value: "1; mode=block" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // eval is only needed by the development server.
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
      `connect-src 'self' ${supabaseUrl} https://accounts.google.com https://github.com https://*.googleapis.com https://*.firebaseio.com ${sentryOrigin}`,
      "img-src 'self' data: blob: https://*.googleusercontent.com https://avatars.githubusercontent.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "frame-src https://accounts.google.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
    ].join("; "),
  },
];

const isExport = process.env.NEXT_EXPORT === "true";

const nextConfig: NextConfig = {
  output: isExport ? "export" : undefined,
  pageExtensions: ["tsx", "ts", "jsx", "js"],
  poweredByHeader: false,
  reactStrictMode: true,
  // For testing from a phone: comma-separated addresses of this computer.
  allowedDevOrigins: process.env.DEV_ORIGINS?.split(",") ?? [],
  turbopack: {},
  async headers() {
    if (isExport) return [];
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  webpack: (config) => {
    if (isExport) {
      config.module.rules.push({
        test: /[\\/]server[\\/]actions\.ts$/,
        use: [
          {
            loader: path.resolve("./scripts/strip-server-actions-loader.cjs"),
          },
        ],
      });
    }
    return config;
  },
};

// With a token, the build sends source maps to Sentry so its error reports name
// the real file and line, then deletes them. Without one the build is unchanged.
export default process.env.SENTRY_AUTH_TOKEN
  ? withSentryConfig(nextConfig, {
      org: process.env.SENTRY_ORG ?? "meet-f5",
      project: process.env.SENTRY_PROJECT ?? "walletshelf",
      authToken: process.env.SENTRY_AUTH_TOKEN,
      telemetry: false,
      sourcemaps: { delete: true },
      // A failed upload must not stop a deploy.
      errorHandler: (error) =>
        console.warn("Sentry source map upload failed:", error.message),
    })
  : nextConfig;
