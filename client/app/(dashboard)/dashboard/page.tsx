"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "@/hooks/useTranslation";
import { courseService } from "@/services/course.service";
import { progressService } from "@/services/progress.service";
import { RiArrowRightLine, RiBookOpenLine, RiMedalLine, RiTimeLine, RiTrophyLine } from "react-icons/ri";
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

function EnrolledCourseCard({ course }: { course: CourseResponseDto }) {
  const { language } = useTranslation();
  const { data } = useQuery({
    queryKey: ["progress", course.id],
    queryFn: () => progressService.getCourseProgress(course.id),
  });
  const progress = data?.data;
  const pct = Math.round(progress?.progressPercentage ?? 0);

  return (
    <div className="technical-card p-5 flex gap-4 rounded border border-border bg-card group hover:border-primary/50 transition-colors relative blueprint-corners">
      <div className="blueprint-corners-inner" />
      <ProgressRing pct={pct} />
      <div className="flex-1 min-w-0 space-y-1 relative z-10">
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
        <Link
          href={`/learn/${course.id}`}
          className="inline-flex items-center gap-1 text-[10px] font-heading font-bold text-primary mt-2 uppercase tracking-wider cursor-pointer"
        >
          {pct === 0 
            ? (language === "en" ? "Start Learning" : "শিখতে শুরু করুন") 
            : pct === 100 
              ? (language === "en" ? "Review Course" : "কোর্স রিভিউ করুন") 
              : (language === "en" ? "Continue" : "চালিয়ে যান")} 
          <RiArrowRightLine />
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { language } = useTranslation();

  const { data: coursesData, isLoading } = useQuery({
    queryKey: ["enrolled-courses"],
    queryFn: () => courseService.getEnrolled(),
  });

  const courses: CourseResponseDto[] = coursesData?.data ?? [];

  return (
    <div className="p-6 lg:p-8 space-y-8 bg-background min-h-screen">
      <title>{language === "en" ? "Overview | Student Dashboard" : "সংক্ষিপ্ত বিবরণ | স্টুডেন্ট ড্যাশবোর্ড"}</title>

      {/* Header */}
      <div>
        <h1 className="font-heading text-lg sm:text-xl font-bold text-heading">
          {language === "en" ? "Welcome back" : "স্বাগতম"}, {user?.fullName?.split(" ")[0]} 👋
        </h1>
        <p className="text-muted-foreground text-xs mt-1 font-sans">
          {language === "en" 
            ? "Pick up where you left off or explore new courses." 
            : "যেখান থেকে শেষ করেছিলেন সেখান থেকে শুরু করুন অথবা নতুন কোর্সসমূহ দেখুন।"}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { 
            label: language === "en" ? "Enrolled Courses" : "এনরোলকৃত কোর্স", 
            value: courses.length, 
            icon: RiBookOpenLine, 
            color: "text-primary" 
          },
          { 
            label: language === "en" ? "Lessons Done" : "সম্পন্ন লেসন", 
            value: "2", 
            icon: RiTimeLine, 
            color: "text-cyan-500" 
          },
          { 
            label: language === "en" ? "Certificates" : "সার্টিফিকেট", 
            value: "0", 
            icon: RiMedalLine, 
            color: "text-amber-500" 
          },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="technical-card p-5 rounded border border-border bg-card relative blueprint-corners">
            <div className="blueprint-corners-inner" />
            <div className={`text-xl font-mono font-bold ${color} relative z-10`}>{value}</div>
            <div className="flex items-center gap-1.5 mt-1 text-[10px] font-heading font-bold uppercase tracking-wider text-muted-foreground relative z-10">
              <Icon className={color} />
              {label}
            </div>
          </div>
        ))}
      </div>

      {/* Enrolled Courses */}
      <div>
        <div className="flex items-center justify-between mb-4 border-b border-border/60 pb-2">
          <h2 className="font-heading text-xs font-bold text-heading uppercase tracking-wider">
            {language === "en" ? "My Courses" : "আমার কোর্সসমূহ"}
          </h2>
          <Link href="/dashboard/courses" className="text-[10px] font-heading font-bold text-primary hover:underline flex items-center gap-1 uppercase tracking-wider">
            {language === "en" ? "View all" : "সব দেখুন"} <RiArrowRightLine />
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2].map(i => (
              <div key={i} className="border border-border p-5 flex gap-4 rounded animate-pulse bg-card">
                <div className="w-[68px] h-[68px] rounded-full bg-muted shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="border border-dashed border-border p-10 text-center rounded bg-card blueprint-corners">
            <div className="blueprint-corners-inner" />
            <RiBookOpenLine className="text-3xl text-primary/60 mx-auto mb-3 animate-pulse" />
            <p className="text-xs text-muted-foreground mb-4 font-sans leading-relaxed">
              {language === "en" ? "You haven't enrolled in any courses yet." : "আপনি এখনও কোনো কোর্সে এনরোল করেননি।"}
            </p>
            <Link href="/courses" className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-primary-foreground text-xs font-heading font-bold hover:opacity-90 transition-opacity uppercase tracking-wider relative z-10 cursor-pointer">
              {language === "en" ? "Browse Courses" : "কোর্সসমূহ দেখুন"} <RiArrowRightLine />
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {courses.map(course => <EnrolledCourseCard key={course.id} course={course} />)}
          </div>
        )}
      </div>
    </div>
  );
}
