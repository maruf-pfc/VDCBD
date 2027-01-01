"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { courseService } from "@/services/course.service";
import { progressService } from "@/services/progress.service";
import { useTranslation } from "@/hooks/useTranslation";
import { RiMedalLine, RiAwardLine, RiLockLine, RiExternalLinkLine, RiArrowRightLine } from "react-icons/ri";
import type { CourseResponseDto } from "@/types";

function CertificateRow({ course }: { course: CourseResponseDto }) {
  const { language } = useTranslation();
  
  // Query completion progress
  const { data: progressRes } = useQuery({
    queryKey: ["progress", course.id],
    queryFn: () => progressService.getCourseProgress(course.id),
  });

  const progress = progressRes?.data;
  const isCompleted = progress?.isCourseCompleted;

  // Query certificate if completed
  const { data: certRes } = useQuery({
    queryKey: ["certificate", course.id],
    queryFn: () => progressService.getCertificate(course.id),
    enabled: !!course.id,
  });

  const cert = certRes?.data;
  const [downloading, setDownloading] = useState(false);
  const download = async () => {
    if (!cert || downloading) return;
    setDownloading(true);
    try {
      const blob = await progressService.downloadCertificate(cert.id);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${cert.certificateNumber}.pdf`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.error(language === "en" ? "Certificate download failed. Please retry." : "সার্টিফিকেট ডাউনলোড করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="rounded border border-border bg-card p-6 flex flex-col md:flex-row gap-5 items-start md:items-center justify-between hover:border-primary/40 hover:shadow-sm transition-all group relative blueprint-corners">
      <div className="blueprint-corners-inner" />
      <div className="flex gap-4 items-center relative z-10">
        <div className={`w-10 h-10 rounded flex items-center justify-center shrink-0 border ${isCompleted ? "bg-amber-500/10 text-amber-500 border-amber-500/25" : "bg-muted/60 text-muted-foreground/40 border-border"}`}>
          {isCompleted ? <RiAwardLine className="text-xl animate-pulse" /> : <RiLockLine className="text-base" />}
        </div>
        <div className="min-w-0 space-y-1">
          <h3 className="font-heading font-bold text-xs leading-snug line-clamp-1 group-hover:text-primary transition-colors text-heading uppercase tracking-wide">
            {course.title}
          </h3>
          <p className="text-[10px] text-muted-foreground font-sans">
            {cert || isCompleted ? (
              <>
                {language === "en" ? "Issued on: " : "প্রদানের তারিখ: "}
                {cert ? new Date(cert.issuedAt).toLocaleDateString(language === "en" ? "en-US" : "bn-BD", { year: "numeric", month: "long", day: "numeric" }) : "..."}
              </>
            ) : (
              <>
                {language === "en" ? "Course is " : "কোর্সটি "}
                <span className="font-mono font-bold">{Math.round(progress?.progressPercentage ?? 0)}%</span>
                {language === "en" ? " complete" : " সম্পন্ন হয়েছে"}
              </>
            )}
          </p>
          {cert && (
            <p className="text-[9px] font-mono bg-muted/60 px-2 py-0.5 rounded text-muted-foreground w-fit border border-border/40">
              ID: {cert.certificateNumber}
            </p>
          )}
        </div>
      </div>

      <div className="relative z-10 w-full md:w-auto">
        {cert || isCompleted ? (
          cert ? (
            <button type="button" disabled={downloading} onClick={download}
              className="w-full md:w-auto px-5 py-2.5 rounded bg-amber-500 text-white text-xs font-heading font-bold uppercase tracking-wider hover:bg-amber-600 transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RiExternalLinkLine className="text-base" /> {downloading ? (language === "en" ? "Downloading..." : "ডাউনলোড হচ্ছে...") : (language === "en" ? "Download Certificate" : "সার্টিফিকেট ডাউনলোড করুন")}
            </button>
          ) : (
            <div className="px-4 py-2 rounded bg-amber-500/10 text-amber-600 text-xs font-heading font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border border-amber-500/20">
              <RiAwardLine className="text-base" /> {language === "en" ? "Certificate not available yet" : "সার্টিফিকেট এখনও প্রস্তুত হয়নি"}
            </div>
          )
        ) : (
          <Link
            href={`/learn/${course.id}`}
            className="w-full md:w-auto px-4 py-2 rounded border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 text-xs font-heading font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer bg-background"
          >
            {language === "en" ? "Complete Course" : "কোর্স সম্পন্ন করুন"} <RiArrowRightLine />
          </Link>
        )}
      </div>
    </div>
  );
}

export default function CertificatesPage() {
  const { language } = useTranslation();

  const { data: coursesData, isLoading } = useQuery({
    queryKey: ["enrolled-courses"],
    queryFn: () => courseService.getEnrolled(),
  });

  const courses: CourseResponseDto[] = coursesData?.data ?? [];

  return (
    <div className="p-6 lg:p-8 space-y-8 bg-background min-h-screen">
      <title>{language === "en" ? "Certificates | Student Dashboard" : "সার্টিফিকেটসমূহ | স্টুডেন্ট ড্যাশবোর্ড"}</title>

      <div>
        <h1 className="font-heading text-lg sm:text-xl font-bold text-heading">
          {language === "en" ? "My Certificates" : "আমার সার্টিফিকেটসমূহ"}
        </h1>
        <p className="text-muted-foreground text-xs mt-1 font-sans">
          {language === "en" 
            ? "View and download your official Victory Design & Construction credentials." 
            : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন-এর অফিসিয়াল সার্টিফিকেটসমূহ দেখুন এবং ডাউনলোড করুন।"}
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map(i => (
            <div key={i} className="rounded border border-border p-6 flex gap-4 animate-pulse bg-card">
              <div className="w-12 h-12 rounded bg-muted shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-3 bg-muted rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="border border-dashed border-border p-12 text-center max-w-lg mx-auto mt-10 rounded bg-card blueprint-corners">
          <div className="blueprint-corners-inner" />
          <RiMedalLine className="text-4xl text-primary/60 mx-auto mb-4 animate-pulse" />
          <h3 className="font-heading font-bold text-sm text-heading mb-1 uppercase tracking-wider">
            {language === "en" ? "No certificates yet" : "এখনও কোনো সার্টিফিকেট অর্জিত হয়নি"}
          </h3>
          <p className="text-xs text-muted-foreground mb-6 font-sans leading-relaxed">
            {language === "en" 
              ? "Enroll in a course and complete all lessons to earn your certificate." 
              : "সার্টিফিকেট অর্জন করতে একটি কোর্সে এনরোল করুন এবং সকল লেসন সম্পন্ন করুন।"}
          </p>
          <Link href="/courses" className="inline-flex items-center gap-2 px-6 py-3 rounded bg-primary text-primary-foreground font-heading font-bold text-xs hover:opacity-90 transition-opacity uppercase tracking-wider relative z-10 cursor-pointer">
            {language === "en" ? "Browse Courses" : "কোর্সসমূহ দেখুন"} <RiArrowRightLine />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {courses.map(course => <CertificateRow key={course.id} course={course} />)}
        </div>
      )}
    </div>
  );
}
