import type { Metadata } from "next";
import { Geist, Manrope, Geist_Mono, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { cn } from "@/lib/utils";
import { AiChatbot } from "@/components/ai-chatbot";

const fontSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const fontHeading = Manrope({
  subsets: ["latin"],
  variable: "--font-heading",
  weight: ["500", "600", "700"],
  display: "swap",
});

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const fontBangla = Noto_Sans_Bengali({ 
  subsets: ["bengali"], 
  variable: "--font-bangla",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://vdcbd.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: "/",
  },
  title: {
    default: "Victory Design & Construction | Architectural & Structural Consultancy",
    template: "%s | Victory Design & Construction",
  },
  description:
    "Victory Design & Construction is a premier architectural, structural engineering, interior design, construction management, and professional engineering consultancy in Bangladesh.",
  keywords: [
    "Victory Design & Construction",
    "VDCBD",
    "Architectural Design Bangladesh",
    "Structural Engineering Consultancy",
    "Interior Design Dhaka",
    "Construction Management",
    "BIM Modeling Services",
    "Quantity Surveying Estimation",
    "RCC Building Structural Design",
    "Civil Engineering Courses Bangladesh",
  ],
  authors: [{ name: "Victory Design & Construction" }],
  creator: "Victory Design & Construction",
  publisher: "Victory Design & Construction",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  icons: {
    icon: "/logo-transparent.png",
    shortcut: "/logo-transparent.png",
    apple: "/logo-transparent.png",
  },
  openGraph: {
    title: "Victory Design & Construction",
    description:
      "Transforming ideas into functional, sustainable, and visually compelling architectural & engineering spaces across Bangladesh.",
    url: "https://vdcbd.com",
    siteName: "Victory Design & Construction",
    images: [
      {
        url: "/logo.png",
        width: 1254,
        height: 1254,
        alt: "Victory Design & Construction Logo",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Victory Design & Construction",
    description: "Architectural, Structural Engineering & Construction Consultancy in Bangladesh.",
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "name": "Victory Design & Construction",
    "alternateName": "VDCBD",
    "url": "https://vdcbd.com",
    "logo": "https://vdcbd.com/logo.png",
    "image": "https://vdcbd.com/logo.png",
    "description": "Premier architectural, structural engineering, interior design, construction management, and professional engineering consultancy in Bangladesh.",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Dhaka",
      "addressCountry": "BD"
    },
    "telephone": "+8801779481486",
    "priceRange": "$$",
    "sameAs": [
      "https://www.facebook.com/vdcbd",
      "https://www.linkedin.com/company/vdcbd"
    ]
  };

  return (
    <html lang="en" suppressHydrationWarning className={cn(fontSans.variable, fontHeading.variable, fontMono.variable, fontBangla.variable)}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body suppressHydrationWarning className="antialiased font-sans overflow-x-hidden">
        <Providers>
          {children}
          <AiChatbot />
        </Providers>
      </body>
    </html>
  );
}
