import createNextIntlPlugin from 'next-intl/plugin';
import type { NextConfig } from "next";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  htmlLimitedBots: /.*/,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    useCache: true,
    serverActions: {
      bodySizeLimit: '4mb',
    },
  },
};

export default withNextIntl(nextConfig);
