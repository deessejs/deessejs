import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import type { NextConfig } from "next";
import { API_BASE_PATH } from "@workspace/api/base-path";

const appDirectory = dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  turbopack: {
    root: resolve(appDirectory, "../.."),
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/.well-known/oauth-protected-resource/:path*",
          destination: `${API_BASE_PATH}/.well-known/oauth-protected-resource/:path*`,
        },
        {
          source: "/schema/project/v1.json",
          destination: `${API_BASE_PATH}/schema/project/v1.json`,
        },
        {
          source: "/api/internal/avatars/cleanup",
          destination: `${API_BASE_PATH}/internal/avatars/cleanup`,
        },
      ],
    }
  },
  transpilePackages: ["@workspace/ui", "@workspace/api", "@workspace/core", "@workspace/utils", "@workspace/content"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "vercel.com",
        pathname: "/api/www/avatar",
      },
    ],
    // Vercel's avatar endpoint returns SVG. The remotePatterns allowlist
    // already restricts to vercel.com/api/www/avatar, so this is safe.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // On networks where DNS64/NAT64 resolves external hostnames to private
    // IPv6 ranges (e.g. 64:ff9b::/96), Next.js's SSRF guard incorrectly
    // rejects the optimization request. Since remotePatterns is already
    // locked to vercel.com/api/www/avatar, allowing local-IP resolution
    // is safe.
    dangerouslyAllowLocalIP: true,
  },
};

export default nextConfig;
