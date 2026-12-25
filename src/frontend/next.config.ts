import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  ...(process.env.PLAYWRIGHT_BUILD === '1' && { distDir: 'out-test' }),
  images: { unoptimized: true },
  devIndicators: false,
};
export default config;
