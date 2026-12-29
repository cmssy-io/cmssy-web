import { CMSSY_RETRY_MODES } from "@cmssy/core";

const DELIVERY_BUDGET_S = CMSSY_RETRY_MODES.build.maxTotalWaitMs / 1000;
const RENDER_HEADROOM_S = 30;

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
    deviceSizes: [640, 800, 1080, 1440, 1920],
    remotePatterns: [{ protocol: "https", hostname: "assets.cmssy.io" }],
  },
  staticPageGenerationTimeout: DELIVERY_BUDGET_S + RENDER_HEADROOM_S,
  experimental: {
    staticGenerationMaxConcurrency: 2,
  },
  // Legacy inbound links. Keep the language and point to the replacement section.
  async redirects() {
    return ["", "/pl"].flatMap(prefix => {
      const startup = prefix ? "cms-dla-startupu" : "choosing-a-cms-for-a-startup";
      return [
        ["/docs/mcp-server", "/docs/api/mcp"],
        ["/docs/blocks/advanced", "/docs/blocks"],
        ["/docs/templates", "/docs/editor/pages#page-types"],
        ["/blog/best-cms-for-startups", `/blog/what-is-headless-cms#${startup}`],
      ].map(([source, destination]) => ({
        source: prefix + source,
        destination: prefix + destination,
        permanent: true,
      }));
    });
  },
  // Every docs page has a Markdown twin at the same address plus ".md".
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/docs.md", destination: "/docs-md" },
        { source: "/docs/:path(.*)\\.md", destination: "/docs-md/:path" },
      ],
    };
  },
};

export default nextConfig;
