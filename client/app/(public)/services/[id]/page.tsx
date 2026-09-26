import { Metadata } from "next";
import ServiceDetailClient from "./ServiceDetailClient";
import type { ServiceResponseDto } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_LOCAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5240/api";

async function getService(id: string): Promise<ServiceResponseDto | null> {
  try {
    const res = await fetch(`${API_URL}/service/${id}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const service = await getService(id);

  if (!service) {
    return {
      title: "Consultancy Service | Victory Design & Construction",
      description: "Professional architectural and structural engineering consultancy service by VDCBD in Bangladesh.",
    };
  }

  const title = `${service.title} | Victory Design & Construction`;
  const description =
    service.description ||
    `Professional ${service.title} services by Victory Design & Construction. BNBC compliant architectural and structural consultancy in Bangladesh.`;
  const bannerImage = service.imageUrl || "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200&auto=format&fit=crop&q=80";

  return {
    title,
    description,
    keywords: [
      service.title,
      service.category || "Engineering Consultancy",
      ...(service.features || []),
      "Victory Design & Construction",
      "VDCBD",
      "Bangladesh Structural Design",
    ],
    alternates: {
      canonical: `/services/${id}`,
    },
    openGraph: {
      title,
      description,
      url: `https://vdcbd.com/services/${id}`,
      type: "website",
      images: [
        {
          url: bannerImage,
          width: 1200,
          height: 630,
          alt: service.title,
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

export default async function DedicatedServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const service = await getService(id);

  const jsonLd = service
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Service",
            "@id": `https://vdcbd.com/services/${id}#service`,
            "name": service.title,
            "description": service.description,
            "category": service.category || "Consultancy",
            "provider": {
              "@type": "Organization",
              "name": "Victory Design & Construction",
              "url": "https://vdcbd.com",
              "logo": "https://vdcbd.com/logo.png"
            },
            "areaServed": {
              "@type": "Country",
              "name": "Bangladesh"
            },
            "hasOfferCatalog": service.features
              ? {
                  "@type": "OfferCatalog",
                  "name": "Deliverables & Scope",
                  "itemListElement": service.features.map((feat, idx) => ({
                    "@type": "Offer",
                    "itemOffered": {
                      "@type": "Service",
                      "name": feat
                    },
                    "position": idx + 1
                  }))
                }
              : undefined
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
                "name": "Services",
                "item": "https://vdcbd.com/services"
              },
              {
                "@type": "ListItem",
                "position": 3,
                "name": service.title,
                "item": `https://vdcbd.com/services/${id}`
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
      <ServiceDetailClient id={id} initialService={service} />
    </>
  );
}
