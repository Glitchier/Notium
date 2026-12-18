import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/site"

// The private pages aren't blocked here on purpose: they carry "noindex", which a crawler can only
// obey if it's allowed to open them.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/files/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
