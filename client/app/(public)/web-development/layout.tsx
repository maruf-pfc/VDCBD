import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Custom Web & Software Development Services | MERN, ASP.NET Core & n8n Automation",
  description:
    "High-performance custom web applications, enterprise ASP.NET Core REST APIs, responsive Next.js architectures, modern CMS websites, and automated n8n business workflows engineered by VDCBD.",
  keywords: [
    "Web Development Bangladesh",
    "Custom Software Development Dhaka",
    "Full-Stack Development MERN",
    "ASP.NET Core Enterprise API",
    "Next.js React Web Development",
    "WordPress Webflow Design Agency",
    "n8n Workflow Automation Bangladesh",
    "Cloud Docker Deployment Services",
    "Victory Technologies Web Services",
  ],
  alternates: {
    canonical: "/web-development",
  },
  openGraph: {
    title: "Custom Web & Software Development Services | VDCBD",
    description:
      "Enterprise software, bespoke Next.js web applications, and automated workflow pipelines built for scale and speed.",
    url: "https://vdcbd.com/web-development",
    images: [
      {
        url: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&auto=format&fit=crop&q=80",
        width: 1200,
        height: 630,
        alt: "VDCBD Web & Software Development",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Custom Web & Software Development Services | VDCBD",
    description:
      "Full-stack MERN, ASP.NET Core enterprise APIs, modern CMS design, and n8n workflow integrations.",
    images: ["https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&auto=format&fit=crop&q=80"],
  },
};

export default function WebDevelopmentLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
