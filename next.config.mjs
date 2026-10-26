/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Don't let webpack bundle pdf-parse / pdfjs — load them at runtime via require.
  experimental: {
    serverComponentsExternalPackages: ["pdf-parse", "@napi-rs/canvas", "@langchain/langgraph", "@langchain/core"],
  },
};

export default nextConfig;
