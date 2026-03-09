/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,

  images: {
    // Allows external images from pravatar and unsplash
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i.pravatar.cc',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com', // ✅ Added Unsplash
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