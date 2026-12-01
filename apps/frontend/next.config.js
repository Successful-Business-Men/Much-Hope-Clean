/*
 * Accounts (login, volunteer profiles, admin) run on Clerk and need
 * NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY. When the
 * publishable key is not set, the Clerk packages are swapped for the small
 * stand-ins in src/site/clerk-off so the public site still builds and runs,
 * with accounts switched off. Set both keys to switch accounts back on.
 */
const clerkOff = !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

const clerkAliases = {
  "@clerk/nextjs": "./src/site/clerk-off/client.tsx",
  "@clerk/nextjs/legacy": "./src/site/clerk-off/legacy.ts",
  "@clerk/nextjs/server": "./src/site/clerk-off/server.ts",
};

// Standard browser protections, sent with every page and file.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  env: {
    NEXT_PUBLIC_ACCOUNTS_ENABLED: clerkOff ? "" : "true",
  },
  ...(clerkOff ? { turbopack: { resolveAlias: clerkAliases } } : {}),
};

module.exports = nextConfig;
