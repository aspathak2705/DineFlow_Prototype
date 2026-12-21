import type { NextConfig } from "next";

const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  ...(isStaticExport
    ? {
        output: "export" as const,
        trailingSlash: true,
        basePath: "/DineFlow_Prototype",
      }
    : {}),
};

export default nextConfig;
