import { Metadata } from "next";
import SeminarDetailClient from "./SeminarDetailClient";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5240/api";

async function getSeminar(id: string) {
  try {
    const res = await fetch(`${API_URL}/seminar/${id}`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.data || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const seminar = await getSeminar(id);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://vdcbd.com";

  if (!seminar) {
    return {
      title: "Seminar Not Found | Victory Design & Construction",
    };
  }

  const title = `${seminar.title} | Victory Design & Construction`;
  const description =
    seminar.description ||
    seminar.fullDescription ||
    "Join expert-led engineering and architectural seminars by Victory Design & Construction (VDCBD).";
  const coverImage =
    seminar.imageUrl ||
    "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200&auto=format&fit=crop&q=80";
  const seminarUrl = `${siteUrl.replace(/\/$/, "")}/seminars/${id}`;

  return {
    title,
    description,
    alternates: {
      canonical: seminarUrl,
    },
    openGraph: {
      title,
      description,
      url: seminarUrl,
      siteName: "Victory Design & Construction (VDCBD)",
      type: "article",
      images: [
        {
          url: coverImage,
          width: 1200,
          height: 630,
          alt: seminar.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [coverImage],
    },
  };
}

export default async function SeminarDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SeminarDetailClient id={id} />;
}
