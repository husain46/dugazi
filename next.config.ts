import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  images: { qualities: [60, 75, 90] }, // 90 for models + product photos (sharp on 3x phones)
  partialPrefetching: true,
  allowedDevOrigins: ["192.168.0.104"], // test on phone/tablet over the same Wi-Fi
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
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
