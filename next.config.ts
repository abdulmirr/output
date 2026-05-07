import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // unsafe-eval needed for Next.js dev, unsafe-inline for theme init script
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' blob: data: https:",
      "font-src 'self'",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
      "frame-ancestors 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // 'standalone' emits a minimal `.next/standalone/server.js` plus the traced
  // node_modules subset. The Electron desktop app bundles this and runs it as
  // a child process — see scripts/bundle-next-for-desktop.mjs and
  // electron/src/main/server-bootstrap.ts. Vercel deploys ignore this output;
  // it only matters for the desktop build.
  output: "standalone",
  // Keep the entire `electron/` sibling project out of the trace. Without
  // this, after the first `npm run build:mac` produces `electron/release/`,
  // a subsequent `next build` traces those signed Output.app frameworks and
  // bundles them recursively into the next standalone output — at which
  // point electron-builder tries to re-sign the embedded framework and
  // fails ("bundle format unrecognized"). The Electron app never imports
  // anything from the web app's tree, so excluding it is safe.
  outputFileTracingExcludes: {
    "*": ["electron/**"],
  },
  cacheComponents: true,
  reactCompiler: true,
  experimental: {
    instantNavigationDevToolsToggle: true,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
