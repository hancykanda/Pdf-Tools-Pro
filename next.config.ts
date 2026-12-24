import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow an isolated production distDir when another session is running a
  // dev/preview build in `.next` on the same source tree.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Don't advertise the framework in response headers (audit: low-severity
  // fingerprinting; nginx' Permissions-Policy/HSTS already cover the rest).
  poweredByHeader: false,
  // Emit `.next/standalone` so the Dockerfile runner stage can copy a
  // self-contained server bundle (`COPY --from=builder /app/.next/standalone ./`).
  output: "standalone",
  // Native addon: keep external so Turbopack does not try to bundle the .node binary.
  serverExternalPackages: ["@napi-rs/canvas"],
  // CV content JSON is read from process.cwd()/content/cv at runtime.
  outputFileTracingIncludes: { "/*": ["./content/cv/**/*"] },
  // Long, immutable cache for hashed build assets and self-hosted fonts/logos.
  async headers() {
    return [
      {
        source: '/_next/static/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/fonts/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/branding/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
  allowedDevOrigins: process.env.ALLOWED_DEV_ORIGINS
    ? process.env.ALLOWED_DEV_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean)
    : ["185.227.108.235", "zevpdf.com"],
  // The custom credential auth pages were replaced by Clerk (`/sign-in`,
  // `/sign-up`). Keep the legacy paths working for any remaining links.
  async redirects() {
    return [
      { source: "/auth/signin", destination: "/sign-in", permanent: false },
      { source: "/auth/register", destination: "/sign-up", permanent: false },
      { source: "/auth/error", destination: "/sign-in", permanent: false },
    ];
  },
};

export default nextConfig;
