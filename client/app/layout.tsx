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
  title: {
    default: "Victory Design & Construction Ltd",
    template: "%s | Victory Design & Construction Ltd",
  },
  description:
    "Expert-led courses in construction, interior design, and structural engineering. Learn online, build with confidence.",
  keywords: ["construction courses", "interior design", "structural engineering", "Bangladesh", "online learning"],
  openGraph: {
    title: "Victory Design & Construction Ltd",
    description: "Expert-led courses in construction and design.",
    type: "website",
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
