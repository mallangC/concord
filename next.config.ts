import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Cache Components is off: OpenNext for Cloudflare does not fully support it
  // yet (pages hang on the Workers runtime). Revisit when
  // https://github.com/opennextjs/opennextjs-cloudflare/pull/1318 lands.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
