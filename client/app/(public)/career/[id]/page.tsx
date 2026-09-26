import { Metadata } from "next";
import JobDetailClient from "./JobDetailClient";
import type { JobResponseDto } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_LOCAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5240/api";

async function getJob(id: string): Promise<JobResponseDto | null> {
  try {
    const res = await fetch(`${API_URL}/job/${id}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const job = await getJob(id);

  if (!job) {
    return {
      title: "Job Opening Not Found | VDCBD Careers",
      description: "Civil engineering, architecture, and technology career opportunities at Victory Design & Construction.",
    };
  }

  const title = `${job.title} (${job.department}) | VDCBD Careers`;
  const description =
    job.description?.slice(0, 160) ||
    `Join Victory Design & Construction as ${job.title} in ${job.location}. ${job.jobType} opportunity. Apply now!`;

  return {
    title,
    description,
    keywords: [
      job.title,
      job.department,
      job.jobType,
      job.location,
      "Engineering Jobs Bangladesh",
      "Civil Engineer Vacancy",
      "VDCBD Careers",
    ],
    alternates: {
      canonical: `/career/${id}`,
    },
    openGraph: {
      title,
      description,
      url: `https://vdcbd.com/career/${id}`,
      type: "website",
      images: [
        {
          url: "https://vdcbd.com/logo.png",
          width: 1200,
          height: 630,
          alt: `${job.title} at VDCBD`,
        },
      ],
    },
  };
}

export default async function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await getJob(id);

  const jsonLd = job
    ? {
        "@context": "https://schema.org",
        "@type": "JobPosting",
        "title": job.title,
        "description": job.description,
        "datePosted": job.createdAt,
        "employmentType": job.jobType?.toUpperCase().includes("PART") ? "PART_TIME" : "FULL_TIME",
        "hiringOrganization": {
          "@type": "Organization",
          "name": "Victory Design & Construction",
          "sameAs": "https://vdcbd.com",
          "logo": "https://vdcbd.com/logo.png"
        },
        "jobLocation": {
          "@type": "Place",
          "address": {
            "@type": "PostalAddress",
            "addressLocality": job.location || "Dhaka",
            "addressCountry": "BD"
          }
        },
        "baseSalary": job.salaryRange
          ? {
              "@type": "MonetaryAmount",
              "currency": "BDT",
              "value": {
                "@type": "QuantitativeValue",
                "unitText": "MONTH"
              }
            }
          : undefined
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
      <JobDetailClient id={id} initialJob={job} />
    </>
  );
}
