/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  eslint: {
    // Lint is run separately; don't block production builds on lint.
    ignoreDuringBuilds: true,
  },
  experimental: {
    // Tree-shake large libraries down to only what each module actually imports.
    // Biggest win for lucide-react (hundreds of icons) and recharts.
    optimizePackageImports: [
      "lucide-react",
      "recharts",
      "date-fns",
      "@tanstack/react-query",
    ],
  },
};

export default nextConfig;
