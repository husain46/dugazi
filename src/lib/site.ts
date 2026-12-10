/** Absolute site URL for metadata, sitemap and robots: the Vercel production domain when deployed, else local. */
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";
