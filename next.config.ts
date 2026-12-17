import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // These run only on the server and ship native/wasm files, so they are not bundled.
  serverExternalPackages: ["@electric-sql/pglite", "@resvg/resvg-js", "harfbuzzjs", "sharp", "pg"],
  // Dev server only: let phones and other computers on the home Wi-Fi load the page's scripts.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  // Make sure the server image renderer's fonts and dish drawings travel with a deployment.
  outputFileTracingIncludes: { "/api/publish": ["./assets/fonts/*", "./public/dishes/*", "./public/photos/*"] },
  turbopack: {
    // The all-countries test copy borrows this folder's node_modules, so it needs a wider root.
    ...(process.env.TURBOPACK_ROOT ? { root: process.env.TURBOPACK_ROOT } : {}),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/dishes/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
      { source: "/photos/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
      { source: "/fonts/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};

export default nextConfig;