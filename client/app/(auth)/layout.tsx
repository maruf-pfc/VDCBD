"use client";

import Image from "next/image";
import { useTranslation } from "@/hooks/useTranslation";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { language } = useTranslation();

  return (
    <div className="min-h-screen flex text-foreground">
      {/* Left decorative panel */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-heading overflow-hidden border-r border-border blueprint-corners">
        <div className="blueprint-corners-inner" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)`,
            backgroundSize: "30px 30px",
          }}
        />
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded flex items-center justify-center bg-primary/10 border border-primary/20">
              <Image
                src="/logo-transparent.png"
                alt="Logo"
                width={100}
                height={100}
                className="w-7 h-7 object-contain"
              />
            </div>
            <span className="text-white font-heading font-bold text-sm tracking-wide">
              {language === "en" ? "Victory Design & Construction" : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}
            </span>
          </div>

          <div className="space-y-6">
            <h2 className="text-3xl font-heading font-bold text-white leading-tight">
              {language === "en" ? (
                <>
                  Build Knowledge.<br />Build Futures.
                </>
              ) : (
                <>
                  জ্ঞান অর্জন করুন।<br />ভবিষ্যত গড়ে তুলুন।
                </>
              )}
            </h2>
            <p className="text-white/70 text-xs sm:text-sm leading-relaxed max-w-sm font-sans">
              {language === "en"
                ? "Join over 2,500 professionals who have advanced their careers with expert-led construction and design courses."
                : "২,৫০০+ পেশাদারের সাথে যুক্ত হোন যারা বিশেষজ্ঞ-পরিচালিত কনস্ট্রাকশন ও ডিজাইন কোর্সের মাধ্যমে তাদের ক্যারিয়ারকে এগিয়ে নিয়েছেন।"}
            </p>
            <div className="flex gap-4 relative z-20">
              {[
                language === "en" ? "2,500+ Students" : "২,৫০০+ শিক্ষার্থী",
                language === "en" ? "15+ Courses" : "১৫+ কোর্স",
                language === "en" ? "50+ Projects" : "৫০+ প্রজেক্ট"
              ].map((stat) => (
                <div key={stat} className="px-3.5 py-1.5 rounded border border-white/10 bg-white/5 backdrop-blur-sm">
                  <span className="text-white text-[11px] font-mono font-semibold">{stat}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-white/40 text-[10px] font-mono">© {new Date().getFullYear()} Victory Design & Construction Ltd.</p>
        </div>
      </div>

      {/* Right: form area */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-[#FAFAFA]">
        {children}
      </div>
    </div>
  );
}
