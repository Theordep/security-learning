import type { NextConfig } from "next";

// Para publicar no GitHub Pages em https://<usuario>.github.io/<repo>/,
// faça o build com NEXT_PUBLIC_BASE_PATH=/<repo>.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
};

export default nextConfig;
