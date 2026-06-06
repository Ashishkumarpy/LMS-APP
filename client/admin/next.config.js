const withBundleAnalyzer = require("@next/bundle-analyzer")({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "randomuser.me" },
    ],
  },
  // Other Next.js configuration options can go here
};

module.exports = withBundleAnalyzer(nextConfig);
