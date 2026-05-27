import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Optional: add your LAN IP or .local hostname for phone/tablet dev access.
  allowedDevOrigins: ["localhost", "127.0.0.1"],
};

export default nextConfig;
