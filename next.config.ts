import type { NextConfig } from "next";

/** Sub-path the app is served from, such as "/own-chat". Empty means the root. */
const basePath = (process.env.BASE_PATH ?? "").replace(/\/+$/, "");

if (basePath && !basePath.startsWith("/")) {
  throw new Error(`BASE_PATH must start with "/", received "${basePath}"`);
}

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
