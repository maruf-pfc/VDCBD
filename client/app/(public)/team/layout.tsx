import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Our Engineering & Design Leadership Team | VDCBD",
  description:
    "Meet the qualified structural engineers, licensed architects, MEP specialists, quantity surveyors, and software engineers behind Victory Design & Construction.",
  keywords: [
    "Structural Engineers Dhaka",
    "Architects in Bangladesh",
    "MEP Engineering Consultants",
    "Quantity Surveyors Bangladesh",
    "Victory Design Leadership Team",
    "VDCBD Engineers",
  ],
  alternates: {
    canonical: "/team",
  },
  openGraph: {
    title: "Our Engineering & Design Leadership Team | VDCBD",
    description:
      "Licensed professionals committed to structural integrity, aesthetic excellence, and precision engineering across Bangladesh.",
    url: "https://vdcbd.com/team",
  },
};

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
