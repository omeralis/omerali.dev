import type { NextConfig } from "next";
const mediaOrigin = new URL(process.env.STRAPI_MEDIA_ORIGIN || process.env.STRAPI_API_URL || process.env.STRAPI_URL || "https://api.omerali.dev");
const nextConfig: NextConfig = {
  output: "standalone",
  // Cyber Imtithal and the GRC platform are one project.
  redirects: async () => [{ source: "/:locale(en|ar)/projects/cyber-imtithal", destination: "/:locale/projects/grc-platform", permanent: true }],
  images: { remotePatterns: [{ protocol: mediaOrigin.protocol === "http:" ? "http" : "https", hostname: mediaOrigin.hostname, port: mediaOrigin.port, pathname: "/**" }] },
};
export default nextConfig;
