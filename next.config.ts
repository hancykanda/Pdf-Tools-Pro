import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit `.next/standalone` so the Dockerfile runner stage can copy a
  // self-contained server bundle (`COPY --from=builder /app/.next/standalone ./`).
  output: "standalone",
  allowedDevOrigins: process.env.ALLOWED_DEV_ORIGINS
    ? process.env.ALLOWED_DEV_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean)
    : ["185.227.108.235"],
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
