import type { Metadata } from "next";
import { Inter, Space_Grotesk, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { cn } from "@/lib/utils";
import { AiChatbot } from "@/components/ai-chatbot";

const fontSans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const fontHeading = Space_Grotesk({ subsets: ["latin"], variable: "--font-heading" });
const fontBangla = Noto_Sans_Bengali({ 
  subsets: ["bengali"], 
  variable: "--font-bangla",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://vdcbd.com"),
  title: {
    default: "Victory Design & Construction Ltd | Architectural & Structural Consultancy",
    template: "%s | Victory Design & Construction Ltd",
  },
  description:
    "Victory Design & Construction Ltd is a premier architectural, structural engineering, interior design, construction management, and professional engineering consultancy in Bangladesh.",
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
  authors: [{ name: "Victory Design & Construction Ltd" }],
  creator: "Victory Design & Construction Ltd",
  publisher: "Victory Design & Construction Ltd",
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
    title: "Victory Design & Construction Ltd",
    description:
      "Transforming ideas into functional, sustainable, and visually compelling architectural & engineering spaces across Bangladesh.",
    url: "https://vdcbd.com",
    siteName: "Victory Design & Construction Ltd",
    images: [
      {
        url: "/logo.png",
        width: 1254,
        height: 1254,
        alt: "Victory Design & Construction Ltd Logo",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Victory Design & Construction Ltd",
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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={cn(fontSans.variable, fontHeading.variable, fontBangla.variable)}>
      <body className="antialiased font-sans">
        <Providers>
          {children}
          <AiChatbot />
        </Providers>
      </body>
    </html>
  );
}
