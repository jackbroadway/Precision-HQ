import type { MetadataRoute } from "next";

const siteUrl = "https://precisionhq.io";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // /journal is a private, login-gated member app; /welcome and
      // /indicator-access are post-payment "what's next" pages reached only
      // by direct link, never by search; /preview is an unlinked draft page.
      disallow: ["/journal", "/admin", "/dashboard", "/welcome", "/indicator-access", "/preview"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
