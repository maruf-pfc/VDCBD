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
  display: "swap",
});

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const fontBangla = Noto_Sans_Bengali({ 
  subsets: ["bengali"], 
  variable: "--font-bangla",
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
    "Victory Design & Construction (VDCBD) is a premier architectural consultancy, structural engineering, interior space planning, construction management, and professional engineering academy in Bangladesh.",
  keywords: [
    "Victory Design & Construction",
    "VDCBD",
    "Architectural Design Bangladesh",
    "Structural Engineering Consultancy Dhaka",
    "BNBC Compliant Structural Design",
    "ETABS Structural Analysis",
    "Interior Design Bangladesh",
    "Modern Interior Design Dhaka",
    "BIM Modeling Services",
    "Revit 3D Modeling MEP",
    "Construction Management Bangladesh",
    "Quantity Surveying & Cost Estimation",
    "RCC Building Detailing",
    "Web & Software Development Dhaka",
    "Full-Stack Development MERN ASP.NET",
    "n8n Workflow Automation",
    "Civil Engineering Training Courses Bangladesh",
    "Revit Course Dhaka",
  ],
  authors: [{ name: "Victory Design & Construction", url: "https://vdcbd.com" }],
  creator: "Victory Design & Construction",
  publisher: "Victory Design & Construction",
  category: "architecture & engineering",
  classification: "Architectural, Structural Engineering, Interior Design & Technology Consultancy",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/logo-transparent.png", sizes: "any" },
      { url: "/logo.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/logo-transparent.png",
    apple: "/logo.png",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Victory Design & Construction | Architectural & Structural Consultancy",
    description:
      "Transforming concepts into functional, sustainable, and aesthetically distinguished architectural landmarks & structural engineering blueprints across Bangladesh.",
    url: "https://vdcbd.com",
    siteName: "Victory Design & Construction",
    images: [
      {
        url: "/logo.png",
        width: 1254,
        height: 1254,
        alt: "Victory Design & Construction Corporate Identity",
      },
    ],
    locale: "en_US",
    alternateLocale: ["bn_BD"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Victory Design & Construction | Architectural & Structural Consultancy",
    description:
      "Premier architectural designs, BNBC-compliant structural engineering, luxury interior planning, and professional civil training in Bangladesh.",
    images: ["/logo.png"],
    creator: "@vdcbd",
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
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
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
  const jsonLdGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://vdcbd.com/#website",
        "url": "https://vdcbd.com",
        "name": "Victory Design & Construction",
        "alternateName": "VDCBD",
        "description": "Architectural Design, Structural Consultancy & Interior Solutions in Bangladesh.",
        "publisher": {
          "@id": "https://vdcbd.com/#organization"
        },
        "inLanguage": ["en", "bn"]
      },
      {
        "@type": ["ProfessionalService", "GeneralContractor"],
        "@id": "https://vdcbd.com/#organization",
        "name": "Victory Design & Construction",
        "alternateName": "VDCBD",
        "url": "https://vdcbd.com",
        "logo": {
          "@type": "ImageObject",
          "url": "https://vdcbd.com/logo.png",
          "caption": "Victory Design & Construction Logo"
        },
        "image": "https://vdcbd.com/logo.png",
        "description": "Premier architectural, structural engineering, interior design, construction management, and professional engineering consultancy in Bangladesh.",
        "telephone": "+8801779481486",
        "email": "vdcbd.official@gmail.com",
        "priceRange": "$$",
        "areaServed": {
          "@type": "Country",
          "name": "Bangladesh"
        },
        "address": [
          {
            "@type": "PostalAddress",
            "name": "Dhaka Main Branch",
            "streetAddress": "Eastern Kamalapur Complex, 2nd Floor, Office No 206",
            "addressLocality": "Kamalapur, Dhaka",
            "postalCode": "1000",
            "addressCountry": "BD"
          },
          {
            "@type": "PostalAddress",
            "name": "Cumilla Branch",
            "streetAddress": "Madhya Bazar, Chandina",
            "addressLocality": "Chandina, Cumilla",
            "addressCountry": "BD"
          }
        ],
        "geo": {
          "@type": "GeoCoordinates",
          "latitude": "23.7314",
          "longitude": "90.4267"
        },
        "openingHoursSpecification": [
          {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
            "opens": "09:00",
            "closes": "18:00"
          }
        ],
        "sameAs": [
          "https://www.facebook.com/vdcbd",
          "https://www.linkedin.com/company/vdcbd"
        ]
      }
    ]
  };

  return (
    <html lang="en" suppressHydrationWarning className={cn(fontSans.variable, fontHeading.variable, fontMono.variable, fontBangla.variable)}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://res.cloudinary.com" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
        />
        {process.env.NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN && (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: process.env.NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN })}
          />
        )}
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
