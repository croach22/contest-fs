/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  images: {
    domains: [
      "d2anlql2zzpo4s.cloudfront.net",
      "dhbbcnlws0uqt.cloudfront.net",
      "dhtj1pbc6sebz.cloudfront.net",
      "project-one-thumbnail.s3.us-west-2.amazonaws.com",
      "img.clerk.com",
      "mixpeek-api.s3.amazonaws.com",
    ],
  },
};

export default nextConfig;
