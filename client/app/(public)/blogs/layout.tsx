import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Engineering, Architecture & Construction Blog | Insights & Guides",
  description:
    "Read the latest engineering articles, BNBC code structural design guides, architectural blueprints, interior renovation tips, and technology insights from the Victory Design & Construction engineering team.",
  keywords: [
    "Civil Engineering Blog Bangladesh",
    "BNBC Building Code Guide",
    "Architectural Trends Dhaka",
    "Interior Renovation Insights",
    "Structural Design Calculations",
    "Construction Engineering Articles",
    "VDCBD Blog",
  ],
  alternates: {
    canonical: "/blogs",
  },
  openGraph: {
    title: "Engineering, Architecture & Construction Blog | VDCBD",
    description:
      "Expert knowledge, structural engineering analysis, and architectural blueprints from Bangladesh's leading consultancy.",
    url: "https://vdcbd.com/blogs",
    type: "website",
  },
};

export default function BlogsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
