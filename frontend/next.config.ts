import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Basic browser protections on every page. (Vercel adds HTTPS-only HSTS itself.)
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" }, // no one can embed Notium to trick clicks
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ]
  },

  // On your PC: send /api/* (except Better Auth's /api/auth/*) to FastAPI on port 8000.
  async rewrites() {
    // On Vercel (it sets VERCEL=1 while building), vercel.json does this routing instead.
    // Anywhere else (`pnpm dev`, or `pnpm build && pnpm start` on your PC) we forward to FastAPI.
    if (process.env.VERCEL) return []
    return {
      beforeFiles: [],
      afterFiles: [],
      fallback: [
        {
          source: "/api/:path*",
          destination: "http://localhost:8000/api/:path*",
        },
      ],
    }
  },
}

export default nextConfig
