import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Las imágenes de productos/logo se suben por server action; el default es
      // 1 MB. Subimos el límite (el máx. real de subida en Vercel es 4.5 MB).
      bodySizeLimit: "5mb",
    },
  },
};

export default nextConfig;
