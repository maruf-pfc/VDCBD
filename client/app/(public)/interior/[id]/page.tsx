import { Metadata } from "next";
import InteriorDetailClient from "./InteriorDetailClient";
import type { ProjectResponseDto } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_LOCAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5240/api";

async function getInteriorProject(id: string): Promise<ProjectResponseDto | null> {
  try {
    const res = await fetch(`${API_URL}/project/${id}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const project = await getInteriorProject(id);

  if (!project) {
    return {
      title: "Interior Project | Victory Design & Construction",
      description: "Modern luxury interior design and space planning portfolio by Victory Design & Construction.",
    };
  }

  const title = `${project.title} | Interior Showcase | VDCBD`;
  const description =
    project.description?.slice(0, 160) ||
    `Bespoke luxury interior project ${project.title} designed and furnished by Victory Design & Construction in ${project.location || "Bangladesh"}.`;
  const bannerImage = project.imageUrl || "https://vdcbd.com/logo.png";

  return {
    title,
    description,
    keywords: [
      project.title,
      project.category || "Interior Design",
      project.location || "Dhaka, Bangladesh",
      "Modern Interior Spaces",
      "Commercial Interior Renovation",
      "Luxury Residential Interior",
      "VDCBD Interior",
    ],
    alternates: {
      canonical: `/interior/${id}`,
    },
    openGraph: {
      title,
      description,
      url: `https://vdcbd.com/interior/${id}`,
      type: "website",
      images: [
        {
          url: bannerImage,
          width: 1200,
          height: 630,
          alt: project.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [bannerImage],
    },
  };
}

export default async function InteriorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getInteriorProject(id);

  const jsonLd = project
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CreativeWork",
            "@id": `https://vdcbd.com/interior/${id}#interior`,
            "name": project.title,
            "description": project.description,
            "image": project.imageUrl,
            "creator": {
              "@type": "Organization",
              "name": "Victory Design & Construction",
              "url": "https://vdcbd.com",
              "logo": "https://vdcbd.com/logo.png"
            },
            "locationCreated": {
              "@type": "Place",
              "name": project.location || "Dhaka, Bangladesh"
            }
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              {
                "@type": "ListItem",
                "position": 1,
                "name": "Home",
                "item": "https://vdcbd.com"
              },
              {
                "@type": "ListItem",
                "position": 2,
                "name": "Interior",
                "item": "https://vdcbd.com/interior"
              },
              {
                "@type": "ListItem",
                "position": 3,
                "name": project.title,
                "item": `https://vdcbd.com/interior/${id}`
              }
            ]
          }
        ]
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <InteriorDetailClient id={id} initialProject={project} />
    </>
  );
}
