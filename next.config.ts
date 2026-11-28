import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  // Local network URL used for the browser/phone preview. Next 16 blocks its
  // development JavaScript requests unless this hostname is explicitly allowed.
  allowedDevOrigins: ["192.168.0.218"],
  // Isolate browser QA from the developer's running Next.js server.
  distDir: process.env.CUSCO_QA === "1" ? ".next-qa" : ".next",
  async headers() {
    return [{ source: "/sw.js", headers: [
      { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
      { key: "Service-Worker-Allowed", value: "/" },
      { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'; object-src 'none'" },
    ] }];
  },
};
export default config;
