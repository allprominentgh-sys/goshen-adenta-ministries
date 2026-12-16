import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/media/", "/member/"],
    },
    sitemap: "https://goshenmin-adenta.com/sitemap.xml",
    host: "https://goshenmin-adenta.com",
  };
}
