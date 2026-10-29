import CourseDetailClient from "./CourseDetailClient";
import { Metadata } from "next";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5240/api";

async function getCourse(id: string) {
  try {
    const res = await fetch(`${API_URL}/course/${id}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.data || null;
  } catch {
    return null;
  }
}

function getFallbackCourseImage(title: string): string {
  const t = (title || "").toLowerCase();
  if (t.includes("autocad")) {
    return "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=1200&auto=format&fit=crop&q=80";
  }
  if (t.includes("revit")) {
    return "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&auto=format&fit=crop&q=80";
  }
  if (t.includes("interior")) {
    return "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1200&auto=format&fit=crop&q=80";
  }
  if (t.includes("structural") || t.includes("etabs")) {
    return "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1200&auto=format&fit=crop&q=80";
  }
  return "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200&auto=format&fit=crop&q=80";
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const course = await getCourse(id);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://vdcbd.com";

  if (!course) {
    return {
      title: "Course Not Found | Victory Design & Construction",
    };
  }

  // Resolve cover photo: preference course.thumbnailUrl > title-based industry photo
  const rawCover = course.thumbnailUrl || getFallbackCourseImage(course.title);
  const coverImageUrl = rawCover.startsWith("http") ? rawCover : `${siteUrl.replace(/\/$/, "")}${rawCover.startsWith("/") ? "" : "/"}${rawCover}`;
  const courseUrl = `${siteUrl.replace(/\/$/, "")}/courses/${id}`;
  const description = course.description || "Enroll in VDCBD Professional Engineering Training. Industry-standard practical courses in Bangladesh.";

  return {
    title: `${course.title} | Victory Design & Construction`,
    description,
    alternates: {
      canonical: courseUrl,
    },
    openGraph: {
      title: `${course.title} | Victory Design & Construction`,
      description,
      url: courseUrl,
      siteName: "Victory Design & Construction (VDCBD)",
      type: "article",
      images: [
        {
          url: coverImageUrl,
          width: 1200,
          height: 630,
          alt: course.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${course.title} | Victory Design & Construction`,
      description,
      images: [coverImageUrl],
    },
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const course = await getCourse(id);
  
  // JSON-LD structured data for SEO Course Object
  const jsonLd = course
    ? {
        "@context": "https://schema.org",
        "@type": "Course",
        "name": course.title,
        "description": course.description,
        "provider": {
          "@type": "Organization",
          "name": "Victory Design & Construction",
          "sameAs": "https://vdcbd.com"
        },
        "hasCourseInstance": {
          "@type": "CourseInstance",
          "courseMode": "Online",
          "instructor": {
            "@type": "Person",
            "name": course.instructorName || "VDCBD Engineering Team"
          }
        }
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
      <CourseDetailClient id={id} initialCourse={course} />
    </>
  );
}
