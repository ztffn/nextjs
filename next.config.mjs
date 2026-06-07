/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // No ESLint config is shipped; type-checking still runs during build.
  eslint: { ignoreDuringBuilds: true },
  images: {
    // FINN serves gallery images from these CDN hosts.
    remotePatterns: [
      { protocol: "https", hostname: "*.finn.no" },
      { protocol: "https", hostname: "images.finncdn.no" },
      { protocol: "https", hostname: "*.finncdn.no" },
    ],
  },
};

export default nextConfig;
