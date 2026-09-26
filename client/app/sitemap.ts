import { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://vdcbd.com";
  const lastModified = new Date();

  const routes = [
    "",
    "/about",
    "/team",
    "/services",
    "/projects",
    "/interior",
    "/courses",
    "/contact",
    "/career",
    "/terms",
    "/privacy",
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified,
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : 0.8,
  }));
}
