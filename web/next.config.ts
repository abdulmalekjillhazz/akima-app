import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Export static HTML/CSS/JS to ./out so Capacitor can bundle it inside Android WebView
  output: "export",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
