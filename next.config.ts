import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    output: "export",
    basePath: "/bandcamp-wrapped",
    assetPrefix: "/bandcamp-wrapped/",
    images: {
        unoptimized: true,
    },
};

export default nextConfig;