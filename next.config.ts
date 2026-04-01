import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Evita erro "Next.js package not found" e problemas de fontes com Turbopack.
  // Use "npm run dev" (Webpack) para desenvolvimento estável.
  experimental: {
    // Use certificados TLS do sistema ao buscar fontes (útil com dev:turbopack).
    turbopackUseSystemTlsCerts: true,
  },
};

export default nextConfig;
