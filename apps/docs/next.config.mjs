import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  transpilePackages: ["@workspace/ui"],
  async redirects() {
    return [
      {
        source: "/docs/framework/blocks",
        destination: "/docs/registry/blocks",
        permanent: true,
      },
      {
        source: "/docs/framework/blocks/:path*",
        destination: "/docs/registry/blocks/:path*",
        permanent: true,
      },
      {
        source: "/docs/community-templates",
        destination: "/docs/registry/templates/community-templates",
        permanent: true,
      },
      {
        source: "/docs/template-authoring",
        destination: "/docs/registry/templates/template-authoring",
        permanent: true,
      },
    ]
  },
}

export default withMDX(config);
