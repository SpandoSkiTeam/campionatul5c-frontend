/** @type {import('next').NextConfig} */
const nextConfig = process.env.CAMPIONATUL_STATIC_EXPORT === "1"
  ? { output: "export", trailingSlash: true }
  : {};

module.exports = nextConfig;
