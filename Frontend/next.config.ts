import type { NextConfig } from "next";

// The browser always calls /api/v1 on this same origin. Next.js forwards those calls to the
// backend, so no CORS setup is needed in the browser. BACKEND_URL is the backend base address
// without /api/v1, for example http://localhost:5000 (see .env.example).
const backend = process.env.BACKEND_URL || "http://localhost:5000";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` }];
  },
};

export default nextConfig;
