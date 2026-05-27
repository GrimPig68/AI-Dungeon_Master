import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "192.168.50.96",
    "tests-macbook-pro.local",
    "adventure-table",
    "adventure-table.local",
  ],
};

export default nextConfig;
