import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Engineering, Architectural & Construction Services | VDCBD",
  description:
    "Explore our complete range of professional engineering services: architectural planning, BNBC-compliant structural engineering, MEP coordination, interior design, quantity takeoff, and site supervision.",
  keywords: [
    "Architectural Design Services Bangladesh",
    "Structural Engineering Consultancy",
    "MEP Coordination Services",
    "BIM Management Bangladesh",
    "Interior Design Services Dhaka",
    "Quantity Takeoff BOQ Preparation",
    "Site Supervision & Quality Audit",
    "Structural Steel Detailing",
    "VDCBD Services",
  ],
  alternates: {
    canonical: "/services",
  },
  openGraph: {
    title: "Engineering, Architectural & Construction Services | VDCBD",
    description:
      "Comprehensive structural, architectural, MEP, and interior solutions designed for maximum safety, sustainability, and visual elegance.",
    url: "https://vdcbd.com/services",
  },
};

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
