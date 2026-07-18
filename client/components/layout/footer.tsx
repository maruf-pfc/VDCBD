"use client";

import Link from "next/link";
import { RiGraduationCapLine, RiFacebookLine, RiInstagramLine, RiLinkedinLine, RiYoutubeLine } from "react-icons/ri";
import { useTranslation } from "@/hooks/useTranslation";
import { useQuery } from "@tanstack/react-query";
import { serviceService } from "@/services/service.service";

export function Footer() {
  const { language } = useTranslation();

  const { data } = useQuery({
    queryKey: ["services"],
    queryFn: () => serviceService.getAll(true),
  });

  const services = data?.data ?? [];

  const servicesLinks = services.length > 0
    ? services.map((s) => ({
        label: s.title,
        href: `/services/${s.id}`,
      }))
    : [
        { label: language === "en" ? "Revit Modeling" : "রেভিট মডেলিং", href: "/" },
        { label: language === "en" ? "Structural BIM" : "স্ট্রাকচারাল বিআইএম", href: "/" },
        { label: language === "en" ? "MEP Coordination" : "এমইপি কোঅর্ডিনেশন", href: "/" },
        { label: language === "en" ? "BIM Management" : "বিআইএম ম্যানেজমেন্ট", href: "/" },
        { label: language === "en" ? "Interior Design" : "ইন্টেরিয়র ডিজাইন", href: "/" },
        { label: language === "en" ? "Quantity Takeoff" : "কোয়ান্টিটি টেকঅফ", href: "/" },
        { label: language === "en" ? "Site Supervision" : "সাইট সুপারভিশন", href: "/" },
        { label: language === "en" ? "Steel Detailing" : "স্টিল ডিটেইলিং", href: "/" },
      ];

  const getFooterLinks = () => ({
    [language === "en" ? "Explore" : "এক্সপ্লোর"]: [
      { label: language === "en" ? "Home" : "হোম", href: "/" },
      { label: language === "en" ? "About Us" : "আমাদের সম্পর্কে", href: "/about" },
      { label: language === "en" ? "Projects" : "প্রজেক্টস", href: "/projects" },
      { label: language === "en" ? "Interior" : "ইন্টেরিয়র", href: "/interior" },
      { label: language === "en" ? "Careers" : "নিয়োগ বিজ্ঞপ্তি", href: "/career" },
      { label: language === "en" ? "Contact" : "যোগাযোগ", href: "/contact" },
    ],
    [language === "en" ? "Resources" : "রিসোর্সসমূহ"]: [
      { label: language === "en" ? "Courses & Trainings" : "কোর্স এবং ট্রেনিং", href: "/courses" },
      { label: language === "en" ? "Insights & Blogs" : "ব্লগ ও আর্টিকেল", href: "/blogs" },
      { label: language === "en" ? "Privacy Policy" : "গোপনীয়তার নীতি", href: "/privacy" },
      { label: language === "en" ? "Terms & Conditions" : "শর্তাবলী", href: "/terms" },
    ],
    [language === "en" ? "Services" : "সার্ভিসসমূহ"]: servicesLinks.slice(0, 6),
  });

  const legalLinks = [
    { label: language === "en" ? "Privacy Policy" : "গোপনীয়তার নীতি", href: "/privacy" },
    { label: language === "en" ? "Terms of Service" : "ব্যবহারের শর্তাবলী", href: "/terms" },
  ];

  const footerLinks = getFooterLinks();

  return (
    <footer className="border-t border-border bg-card mt-20 relative blueprint-corners">
      <div className="blueprint-corners-inner" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded bg-primary flex items-center justify-center">
                <RiGraduationCapLine className="text-primary-foreground text-lg" />
              </div>
              <span className="font-heading font-bold text-sm tracking-tight text-heading uppercase">
                VDC<span className="text-primary">BD</span>
              </span>
            </Link>
            <p className="text-xs text-muted-foreground leading-relaxed font-sans font-medium">
              {language === "en" 
                ? "Build Knowledge. Build Futures. Expert-led training in construction, design, and engineering." 
                : "জ্ঞান অর্জন করুন। ভবিষ্যৎ গড়ুন। কনস্ট্রাকশন, ডিজাইন এবং ইঞ্জিনিয়ারিংয়ে বিশেষজ্ঞ-পরিচালিত প্রশিক্ষণ।"}
            </p>
            <div className="flex items-center gap-3 pt-1">
              {[
                { icon: RiFacebookLine, href: "https://www.facebook.com/profile.php?id=61561600921317" },
                { icon: RiInstagramLine, href: "https://www.instagram.com/misho.mh" },
                { icon: RiLinkedinLine, href: "https://www.linkedin.com/in/mdmarufsarker/" },
                { icon: RiYoutubeLine, href: "https://www.youtube.com/@vdcbd" },
              ].map(({ icon: Icon, href }, i) => (
                <a
                  key={i}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/45 transition-colors cursor-pointer bg-background"
                >
                  <Icon className="text-sm" />
                </a>
              ))}
            </div>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category} className="space-y-3">
              <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-heading">{category}</h4>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors font-sans font-medium"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 pt-6 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] text-muted-foreground font-mono uppercase tracking-wider">
          <span className="normal-case">
            {language === "en" ? "Design and Developed by " : "ডিজাইন এবং ডেভেলপ করেছেন "}
            <a
              href="https://www.linkedin.com/in/mdmarufsarker/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors underline font-sans font-semibold"
            >
              Md. Maruf Sarker
            </a>
          </span>
          <div className="flex items-center gap-4">
            {legalLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="hover:text-primary transition-colors cursor-pointer"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
