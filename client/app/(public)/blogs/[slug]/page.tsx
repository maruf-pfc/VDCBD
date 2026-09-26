import { Metadata } from "next";
import BlogDetailClient from "./BlogDetailClient";
import type { BlogPostResponseDto } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_LOCAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5240/api";

async function getBlogPost(slug: string): Promise<BlogPostResponseDto | null> {
  try {
    const res = await fetch(`${API_URL}/blog/${slug}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    return {
      title: "Article Not Found | VDCBD Publications",
      description: "Engineering and architectural research article by Victory Design & Construction.",
    };
  }

  const title = `${post.title} | VDCBD Publications`;
  const description = post.summary || "Read this architectural & engineering publication by Victory Design & Construction.";
  const postUrl = `https://vdcbd.com/blogs/${slug}`;
  const bannerImage = post.imageUrl || "https://vdcbd.com/logo.png";

  return {
    title,
    description,
    authors: [{ name: post.authorName || "VDCBD Engineering Team" }],
    alternates: {
      canonical: `/blogs/${slug}`,
    },
    openGraph: {
      title,
      description,
      url: postUrl,
      type: "article",
      publishedTime: post.createdAt,
      authors: [post.authorName || "Victory Design & Construction"],
      images: [
        {
          url: bannerImage,
          width: 1200,
          height: 630,
          alt: post.title,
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

export default async function BlogDetailsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  const jsonLd = post
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BlogPosting",
            "@id": `https://vdcbd.com/blogs/${slug}#article`,
            "headline": post.title,
            "description": post.summary,
            "image": post.imageUrl || "https://vdcbd.com/logo.png",
            "datePublished": post.createdAt,
            "dateModified": post.updatedAt || post.createdAt,
            "mainEntityOfPage": `https://vdcbd.com/blogs/${slug}`,
            "author": {
              "@type": "Person",
              "name": post.authorName || "VDCBD Editorial Staff"
            },
            "publisher": {
              "@type": "Organization",
              "name": "Victory Design & Construction",
              "logo": {
                "@type": "ImageObject",
                "url": "https://vdcbd.com/logo.png"
              }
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
                "name": "Blogs",
                "item": "https://vdcbd.com/blogs"
              },
              {
                "@type": "ListItem",
                "position": 3,
                "name": post.title,
                "item": `https://vdcbd.com/blogs/${slug}`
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
      <BlogDetailClient slug={slug} initialPost={post} />
    </>
  );
}
