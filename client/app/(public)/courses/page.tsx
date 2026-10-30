"use client";

import { useState } from "react";
import Link from "next/link";

import { useQuery } from "@tanstack/react-query";
import {
  RiArrowRightLine,
  RiGraduationCapLine,
  RiSearchLine,
  RiUserLine,
} from "react-icons/ri";
import { courseService } from "@/services/course.service";
import type { CourseResponseDto } from "@/types";
import { CmsContent } from "@/components/cms-content";
import { useTranslation } from "@/hooks/useTranslation";
import { getInstructorPhoto } from "@/lib/utils";

function formatPrice(price: number) {
  return "৳" + new Intl.NumberFormat("en-BD", {
    maximumFractionDigits: 0,
  }).format(price);
}

function getCourseImage(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("autocad")) {
    return "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80";
  }
  if (t.includes("revit")) {
    return "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80";
  }
  if (t.includes("interior")) {
    return "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&auto=format&fit=crop&q=80";
  }
  if (t.includes("structural") || t.includes("etabs")) {
    return "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80";
  }
  return "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&auto=format&fit=crop&q=80";
}

export default function CoursesPage() {
  const [search, setSearch] = useState("");
  const { language } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: ["courses"],
    queryFn: () => courseService.getAll(true),
  });

  const courses: CourseResponseDto[] = data?.data ?? [];
  const filtered = courses.filter(
    (c) =>
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase()) ||
      (c.instructorName ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen pt-24">
      <title>{language === "en" ? "Professional Courses | Victory Design & Construction" : "প্রফেশনাল কোর্সসমূহ | ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}</title>
      
      {/* Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-2xl">
          <p className="section-label mb-2">
            {language === "en" ? "All Academy Courses" : "সকল একাডেমি কোর্সসমূহ"}
          </p>
          <h1 className="section-heading mb-4">
            {language === "en" ? "Build Skills That Matter" : "ভবিষ্যত গড়ার উপযোগী দক্ষতা অর্জন করুন"}
          </h1>
          <CmsContent
            identifier="academy-training-tagline"
            fallback={
              language === "en" 
                ? "Expert-crafted courses in construction, interior design, and structural engineering — learn at your own pace with certificate on completion."
                : "কনস্ট্রাকশন, ইন্টেরিয়র ডিজাইন এবং স্ট্রাকচারাল ইঞ্জিনিয়ারিংয়ের ওপর বিশেষজ্ঞ-নেতৃত্বাধীন কোর্সসমূহ — সার্টিফিকেটসহ আপনার সুবিধাজনক সময়ে শিখুন।"
            }
            className="section-subheading"
            as="p"
          />
        </div>

        {/* Search */}
        <div className="mt-8 relative max-w-md">
          <RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder={language === "en" ? "Search courses..." : "কোর্স খুঁজুন..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
          />
        </div>
      </div>

      {/* Course Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="rounded border border-border overflow-hidden animate-pulse bg-card"
              >
                <div className="h-44 bg-muted" />
                <div className="p-5 space-y-3">
                  <div className="h-3 bg-muted rounded w-1/3" />
                  <div className="h-4 bg-muted rounded w-4/5" />
                  <div className="h-3 bg-muted rounded w-full" />
                  <div className="h-3 bg-muted rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <RiGraduationCapLine className="text-6xl text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-heading font-bold mb-2 text-heading">{language === "en" ? "No courses found" : "কোনো কোর্স খুঁজে পাওয়া যায়নি"}</h3>
            <p className="text-muted-foreground text-sm">
              {language === "en" ? "Try adjusting your search query." : "অনুগ্রহ করে আপনার অনুসন্ধানের শব্দটি পরিবর্তন করে চেষ্টা করুন।"}
            </p>
          </div>
        ) : (
          <>
            <p className="text-xs sm:text-sm text-muted-foreground mb-6 font-mono">
              {language === "en" ? (
                <>
                  Showing <span className="font-semibold text-foreground">{filtered.length}</span> course{filtered.length !== 1 ? "s" : ""}
                </>
              ) : (
                <>
                  মোট <span className="font-semibold text-foreground">{filtered.length}</span>টি কোর্স প্রদর্শিত হচ্ছে
                </>
              )}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((course) => (
                <Link
                  key={course.id}
                  href={`/courses/${course.id}`}
                  className="technical-card group overflow-hidden flex flex-col rounded-md blueprint-corners"
                >
                  <div className="blueprint-corners-inner" />
                  {/* Thumbnail */}
                  <div className="h-44 relative overflow-hidden bg-muted shrink-0">
                    <img
                      src={course.thumbnailUrl || getCourseImage(course.title)}
                      alt={course.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
                    />
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors duration-200" />
                    <div className="absolute top-3 right-3 z-10">
                      <span className="px-2.5 py-1 rounded bg-primary/95 text-primary-foreground text-xs font-mono font-bold shadow-sm backdrop-blur-xs">
                        {formatPrice(course.price)}
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-5 flex flex-col flex-1 justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono font-semibold uppercase">
                        <img
                          src={getInstructorPhoto(course.instructorName, course.instructorImageUrl)}
                          alt=""
                          className="w-4 h-4 rounded-full object-cover shrink-0 ring-1 ring-border"
                          onError={(e) => {
                            const target = e.currentTarget as HTMLImageElement;
                            if (!target.src.endsWith("/partners/Male.png")) {
                              target.src = "/partners/Male.png";
                            }
                          }}
                        />
                        <span>{course.instructorName ?? (language === "en" ? "Victory Design & Construction Team" : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন টিম")}</span>
                      </div>

                      <h3 className="font-heading font-bold text-base sm:text-lg text-heading leading-snug group-hover:text-primary transition-colors line-clamp-2">
                        {course.title}
                      </h3>

                      <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed font-sans">
                        {course.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-border/60 pt-3">
                      <span className="font-mono font-bold text-sm text-heading">
                        {formatPrice(course.price)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-primary font-heading font-bold uppercase tracking-wider group-hover:translate-x-0.5 transition-transform">
                        {language === "en" ? "View Course" : "কোর্সটি দেখুন"} <RiArrowRightLine />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
