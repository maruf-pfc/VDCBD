import { MetadataRoute } from "next";

const STATIC_SERVICE_IDS = [
  "3e1d1f05-4c07-4e36-bce7-d86b97f08cf2",
  "4ec27181-e23a-4469-8d1e-c287ba673cf7",
  "9c7f99dc-ddb9-46fe-b150-0a3bab2cb7d4",
  "538c5810-c04c-4a0a-9eb3-7ba8b7b296a2",
  "0ff7ccf6-01af-4126-b417-c76ac973569a",
  "d6ccacc1-1d09-4b33-a7b2-6222194f1a2c",
  "90f7c974-8086-4825-8765-5c9f09a01beb",
  "ac8f4bac-4e22-40c2-af05-afcf0cba3c7b",
  "9e9f6186-3c1c-406c-aa60-dbcaa4772da4",
  "0f398678-3951-426a-9cf4-d3075d3111ab",
  "51890d2d-73c5-4c4d-8e11-c41f87b3c255",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://vdcbd.com";
  const lastModified = new Date();

  // Core Landing Pages with specific priority weighting
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/services`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/projects`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/projects?category=design`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/projects?category=construction`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/interior`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/interior?category=design`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/interior?category=construction`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/web-development`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/courses`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/about`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/team`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/blogs`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/seminars`,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${baseUrl}/career`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  // Dynamic Service Detail Pages
  const serviceRoutes: MetadataRoute.Sitemap = STATIC_SERVICE_IDS.map((id) => ({
    url: `${baseUrl}/services/${id}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  // Dynamic published public content fetched if API is reachable
  const dynamicBlogRoutes: MetadataRoute.Sitemap = [];
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_LOCAL_API_URL || "http://localhost:5240/api";
  try {
    const res = await fetch(`${apiUrl}/blog?publishedOnly=true`, { next: { revalidate: 3600 } });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.data)) {
        for (const blog of data.data) {
          if (blog?.slug) {
            dynamicBlogRoutes.push({
              url: `${baseUrl}/blogs/${blog.slug}`,
              lastModified: blog.updatedAt ? new Date(blog.updatedAt) : lastModified,
              changeFrequency: "weekly",
              priority: 0.7,
            });
          }
        }
      }
    }
  } catch {
    // Gracefully continue with static routes if API offline during build
  }

  const dynamicRoutes = (await Promise.all([
    { endpoint: "course?publishedOnly=true", path: "courses" },
    { endpoint: "project?publishedOnly=true", path: "projects" },
    { endpoint: "jobpost?publishedOnly=true", path: "career" },
    { endpoint: "seminar?activeOnly=true", path: "seminars" },
  ].map(async ({ endpoint, path }): Promise<MetadataRoute.Sitemap> => {
    try {
      const res = await fetch(`${apiUrl}/${endpoint}`, { next: { revalidate: 3600 } });
      if (!res.ok) return [];
      const payload = await res.json();
      return Array.isArray(payload?.data) ? payload.data.filter((item: { id?: string }) => typeof item.id === "string").map((item: { id: string }) => ({
        url: `${baseUrl}/${path}/${encodeURIComponent(item.id)}`,
        changeFrequency: "weekly",
        priority: 0.7,
      })) : [];
    } catch {
      return [];
    }
  }))).flat();
  return [...staticRoutes, ...serviceRoutes, ...dynamicRoutes, ...dynamicBlogRoutes];
}
