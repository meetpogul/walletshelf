import { MetadataRoute } from "next";

import { siteUrl } from "@/shared/constants/site";

export const dynamic = "force-static";

// Only the pages anyone can read without signing in.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/privacy", "/terms"].map((path) => ({
    url: `${siteUrl()}${path}`,
  }));
}
