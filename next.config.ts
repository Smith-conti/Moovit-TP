import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  // Isolate browser QA from the developer's running Next.js server.
  distDir: process.env.CUSCO_QA === "1" ? ".next-qa" : ".next",
};
export default config;
