import { MetadataRoute } from "next";

import { siteUrl } from "@/shared/constants/site";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    // Page files stay crawlable: without them the page cannot be rendered.
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
