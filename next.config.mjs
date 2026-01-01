/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,

  images: {
    // Allows external images from pravatar
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i.pravatar.cc',
        pathname: '/**',
      },
    ],
    // Your existing local patterns
    localPatterns: [
      {
        pathname: '/**',               // ✅ Allow ALL images inside /public
      },
      {
        pathname: '/uploads/profiles/**', 
      },
      {
        pathname: '/avatar.png', 
      },
    ],
  },
};

export default nextConfig;