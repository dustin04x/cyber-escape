const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/cyber/:path*",
        destination: `${process.env.CYBER_API_URL || "http://localhost:8080"}/:path*`,
      },
    ];
  },
};

export default nextConfig;
