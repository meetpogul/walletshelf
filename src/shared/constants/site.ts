// The address the app is served from, for links that must be absolute. Vercel
// supplies the production address when none is configured.
export function siteUrl() {
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");

  return url.replace(/\/+$/, "");
}
