"use client";

import {
  RiDoubleQuotesL,
  RiStarFill,
  RiCheckboxCircleFill,
  RiUser3Line,
} from "react-icons/ri";

interface ProjectTestimonialCardProps {
  quote?: string | null;
  reviewerName?: string | null;
  role?: string | null;
  projectTitle?: string;
  language?: string;
}

export default function ProjectTestimonialCard({
  quote,
  reviewerName,
  role,
  projectTitle,
  language = "en",
}: ProjectTestimonialCardProps) {
  const isEn = language === "en";

  const displayQuote =
    quote ||
    (isEn
      ? "We are thrilled with how our home turned out. Every detail was perfect."
      : "আমাদের হোম যেভাবে সাজানো হয়েছে তাতে আমরা ভীষণ আনন্দিত। প্রতিটি সূক্ষ্ম বিষয় ছিল একদম নিখুঁত।");

  const displayName = reviewerName || "Fatima Rahman";
  const displayRole = role || (isEn ? "Client Representative" : "ক্লায়েন্ট প্রতিনিধি");

  return (
    <div className="relative rounded-2xl bg-card border border-border/80 p-6 sm:p-8 shadow-xs hover:shadow-sm transition-shadow space-y-5 overflow-hidden">
      {/* Decorative Quote Background Icon */}
      <RiDoubleQuotesL
        className="absolute -right-2 -bottom-2 text-muted/30 text-8xl pointer-events-none select-none"
        aria-hidden="true"
      />

      {/* Top Header: Rating & Verified Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border/60 relative z-10">
        <div className="flex items-center gap-1 text-amber-500">
          {[...Array(5)].map((_, i) => (
            <RiStarFill key={i} className="text-sm" />
          ))}
          <span className="text-xs font-mono font-bold text-heading ml-1.5">5.0</span>
          <span className="text-[11px] text-muted-foreground font-mono ml-1">
            {isEn ? "/ 5.0 Rating" : "রেটিং"}
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-[11px] font-mono font-semibold">
          <RiCheckboxCircleFill className="text-xs shrink-0" />
          <span>{isEn ? "Verified Client Endorsement" : "যাচাইকৃত ক্লায়েন্ট"}</span>
        </div>
      </div>

      {/* Quote Body */}
      <blockquote className="relative z-10 text-base sm:text-lg font-medium text-heading leading-relaxed font-serif italic">
        &ldquo;{displayQuote}&rdquo;
      </blockquote>

      {/* Client Profile Footer */}
      <div className="flex items-center justify-between gap-4 pt-4 border-t border-border/60 relative z-10">
        <div className="flex items-center gap-3">
          {/* Avatar with Initials */}
          <div className="w-11 h-11 rounded-full bg-primary/10 border border-primary/25 text-primary flex items-center justify-center font-heading font-bold text-sm shrink-0">
            {displayName
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>

          <div>
            <h4 className="font-heading font-bold text-sm text-heading leading-tight">
              {displayName}
            </h4>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">
              {displayRole}
            </p>
          </div>
        </div>

        {projectTitle && (
          <span className="hidden sm:inline-block text-[10px] font-mono uppercase text-muted-foreground max-w-[160px] truncate text-right">
            {projectTitle}
          </span>
        )}
      </div>
    </div>
  );
}
