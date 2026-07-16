import CourseDetailClient from "./CourseDetailClient";
import { Metadata } from "next";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5240/api";

async function getCourse(id: string) {
  try {
    const res = await fetch(`${API_URL}/course/${id}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.data || null;
  } catch (e) {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const course = await getCourse(id);
  if (!course) {
    return {
      title: "Course Not Found | Victory Design & Construction Ltd",
    };
  }
  return {
    title: `${course.title} | Victory Design & Construction Ltd`,
    description: course.description || "Enroll in VDCBD Professional Engineering Training. Industry-standard practical courses in Bangladesh.",
    openGraph: {
      title: `${course.title} | Victory Design & Construction Ltd`,
      description: course.description || "Enroll in VDCBD Professional Engineering Training. Industry-standard practical courses in Bangladesh.",
      type: "website",
      images: [
        {
          url: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800",
          width: 1200,
          height: 630,
          alt: course.title,
        },
      ],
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
          "name": "Victory Design & Construction Ltd",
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
