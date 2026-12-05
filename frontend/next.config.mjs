/** @type {import('next').NextConfig} */
// NEXT_DIST_DIR lets a verification build run beside a live `next dev` without sharing .next.
const nextConfig = { reactStrictMode: true, devIndicators: false, distDir: process.env.NEXT_DIST_DIR || ".next" };
export default nextConfig;
