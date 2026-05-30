import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow phones/tablets on home Wi-Fi (dev server is usually started on localhost).
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "192.168.50.96",
    "192.168.*.*",
    "10.*.*.*",
    "*.local",
  ],
};

export default nextConfig;
