"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { courseService } from "@/services/course.service";
import { progressService } from "@/services/progress.service";
import { useTranslation } from "@/hooks/useTranslation";
import { RiArrowRightLine, RiBookOpenLine, RiTimeLine, RiTrophyLine } from "react-icons/ri";
import type { CourseResponseDto } from "@/types";

function ProgressRing({ pct }: { pct: number }) {
  const r = 28;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width="68" height="68" viewBox="0 0 68 68" className="shrink-0">
      <circle cx="34" cy="34" r={r} fill="none" stroke="currentColor" strokeWidth="5" className="text-muted/20" />
      <circle
        cx="34" cy="34" r={r} fill="none" stroke="currentColor" strokeWidth="5"
        strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round"
        strokeDashoffset={circ / 4} className="text-primary transition-all duration-700"
      />
      <text x="34" y="38" textAnchor="middle" className="text-[11px] font-mono font-bold fill-foreground">{pct}%</text>
    </svg>
  );
}

function CourseCard({ course }: { course: CourseResponseDto }) {
  const { language } = useTranslation();
  const { data } = useQuery({
    queryKey: ["progress", course.id],
    queryFn: () => progressService.getCourseProgress(course.id),
  });
  const progress = data?.data;
  const pct = Math.round(progress?.progressPercentage ?? 0);

  return (
    <div className="technical-card p-6 flex flex-col md:flex-row gap-5 items-start md:items-center justify-between rounded border border-border bg-card group hover:border-primary/50 transition-colors relative blueprint-corners">
      <div className="blueprint-corners-inner" />
      <div className="flex gap-4 items-center relative z-10">
        <ProgressRing pct={pct} />
        <div className="min-w-0 space-y-1">
          <h3 className="font-heading font-bold text-xs leading-snug line-clamp-2 group-hover:text-primary transition-colors text-heading uppercase tracking-wide">
            {course.title}
          </h3>
          <p className="text-[10px] text-muted-foreground font-sans font-medium">{course.instructorName}</p>
          <div className="flex items-center gap-3 pt-1 text-[10px] text-muted-foreground font-mono">
            <span className="flex items-center gap-1">
              <RiTimeLine className="text-primary" />
              {progress ? `${progress.completedLessons}/${progress.totalLessons} ${language === "en" ? "lessons" : "লেসন"}` : "—"}
            </span>
            {progress?.isCourseCompleted && (
              <span className="flex items-center gap-1 text-green-500 font-bold">
                <RiTrophyLine /> {language === "en" ? "Completed" : "সম্পন্ন"}
              </span>
            )}
          </div>
        </div>
      </div>
      
      <Link
        href={`/learn/${course.id}`}
        className="w-full md:w-auto px-5 py-2.5 text-center rounded bg-primary text-primary-foreground text-xs font-heading font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-1 shadow-sm uppercase tracking-wider relative z-10 cursor-pointer"
      >
        {pct === 0 
          ? (language === "en" ? "Start Course" : "কোর্স শুরু করুন") 
          : pct === 100 
            ? (language === "en" ? "Review Material" : "ম্যাটেরিয়াল রিভিউ") 
            : (language === "en" ? "Continue Learning" : "পড়াশোনা চালিয়ে যান")}{" "}
        <RiArrowRightLine />
      </Link>
    </div>
  );
}

export default function MyCoursesPage() {
  const { language } = useTranslation();
  const { data: coursesData, isLoading } = useQuery({
    queryKey: ["enrolled-courses"],
    queryFn: () => courseService.getEnrolled(),
  });

  const courses: CourseResponseDto[] = coursesData?.data ?? [];

  return (
    <div className="p-6 lg:p-8 space-y-8 bg-background min-h-screen">
      <title>{language === "en" ? "My Courses | Student Dashboard" : "আমার কোর্সসমূহ | স্টুডেন্ট ড্যাশবোর্ড"}</title>

      <div>
        <h1 className="font-heading text-lg sm:text-xl font-bold text-heading">
          {language === "en" ? "My Enrolled Courses" : "আমার এনরোলকৃত কোর্সসমূহ"}
        </h1>
        <p className="text-muted-foreground text-xs mt-1 font-sans">
          {language === "en" 
            ? "Track your progress and access your learning materials." 
            : "আপনার অগ্রগতি ট্র্যাক করুন এবং কোর্স ম্যাটেরিয়াল ব্যবহার করুন।"}
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="border border-border p-6 flex gap-4 rounded animate-pulse bg-card">
              <div className="w-[68px] h-[68px] rounded-full bg-muted shrink-0" />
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
          <RiBookOpenLine className="text-4xl text-primary/60 mx-auto mb-4 animate-pulse" />
          <h3 className="font-heading font-bold text-sm text-heading mb-1 uppercase tracking-wider">
            {language === "en" ? "No active enrollments" : "কোনো সক্রিয় এনরোলমেন্ট নেই"}
          </h3>
          <p className="text-xs text-muted-foreground mb-6 font-sans leading-relaxed">
            {language === "en" 
              ? "Explore our expert-led courses to start learning." 
              : "শিখতে শুরু করতে আমাদের বিশেষজ্ঞ-পরিচালিত কোর্সসমূহ এক্সপ্লোর করুন।"}
          </p>
          <Link href="/courses" className="inline-flex items-center gap-2 px-6 py-3 rounded bg-primary text-primary-foreground font-heading font-bold text-xs hover:opacity-90 transition-opacity uppercase tracking-wider relative z-10 cursor-pointer">
            {language === "en" ? "Browse Courses" : "কোর্সসমূহ দেখুন"} <RiArrowRightLine />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {courses.map(course => <CourseCard key={course.id} course={course} />)}
        </div>
      )}
    </div>
  );
}
