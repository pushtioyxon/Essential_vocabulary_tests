import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev serverni ngrok orqali ko'rsatish uchun (faqat `next dev` ga taalluqli)
  allowedDevOrigins: ["*.ngrok-free.dev", "*.ngrok-free.app", "*.ngrok.app"],
  cacheComponents: true,
  partialPrefetching: true,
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
