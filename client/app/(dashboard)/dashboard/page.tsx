"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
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
      <circle cx="34" cy="34" r={r} fill="none" stroke="currentColor" strokeWidth="5" className="text-muted/50" />
      <circle
        cx="34" cy="34" r={r} fill="none" stroke="currentColor" strokeWidth="5"
        strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round"
        strokeDashoffset={circ / 4} className="text-primary transition-all duration-700"
      />
      <text x="34" y="38" textAnchor="middle" className="text-[11px] font-bold fill-foreground">{pct}%</text>
    </svg>
  );
}

function EnrolledCourseCard({ course }: { course: CourseResponseDto }) {
  const { data } = useQuery({
    queryKey: ["progress", course.id],
    queryFn: () => progressService.getCourseProgress(course.id),
  });
  const progress = data?.data;
  const pct = Math.round(progress?.progressPercentage ?? 0);

  return (
    <div className="technical-card p-5 flex gap-4 rounded-md group hover:border-primary/50 transition-colors">
      <ProgressRing pct={pct} />
      <div className="flex-1 min-w-0 space-y-1">
        <h3 className="font-heading font-bold text-sm leading-snug line-clamp-2 group-hover:text-primary transition-colors">
          {course.title}
        </h3>
        <p className="text-xs text-muted-foreground font-sans">{course.instructorName}</p>
        <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground font-mono">
          <span className="flex items-center gap-1">
            <RiTimeLine className="text-primary" />
            {progress ? `${progress.completedLessons}/${progress.totalLessons} lessons` : "—"}
          </span>
          {progress?.isCourseCompleted && (
            <span className="flex items-center gap-1 text-green-500 font-bold">
              <RiTrophyLine /> Completed
            </span>
          )}
        </div>
        <Link
          href={`/learn/${course.id}`}
          className="inline-flex items-center gap-1 text-xs font-heading font-bold text-primary mt-2 uppercase tracking-wider"
        >
          {pct === 0 ? "Start Learning" : pct === 100 ? "Review Course" : "Continue"} <RiArrowRightLine />
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();

  const { data: coursesData, isLoading } = useQuery({
    queryKey: ["enrolled-courses"],
    queryFn: () => courseService.getEnrolled(),
  });

  const courses: CourseResponseDto[] = coursesData?.data ?? [];

  return (
    <div className="p-6 lg:p-8 space-y-8 bg-background min-h-screen">
      {/* Header */}
      <div>
        <h1 className="font-heading text-2xl font-bold text-heading">
          Good morning, {user?.fullName?.split(" ")[0]} 👋
        </h1>
        <p className="text-muted-foreground text-sm mt-1 font-sans">
          Pick up where you left off or explore new courses.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Enrolled Courses", value: courses.length, icon: RiBookOpenLine, color: "text-primary" },
          { label: "Lessons Done", value: "2", icon: RiTimeLine, color: "text-cyan-500" },
          { label: "Certificates", value: "0", icon: RiMedalLine, color: "text-amber-500" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="technical-card p-5 rounded-md">
            <div className={`text-2xl font-heading font-bold ${color}`}>{value}</div>
            <div className="flex items-center gap-1.5 mt-1 text-xs font-sans text-muted-foreground">
              <Icon className={color} />
              {label}
            </div>
          </div>
        ))}
      </div>

      {/* Enrolled Courses */}
      <div>
        <div className="flex items-center justify-between mb-4 border-b border-border/80 pb-2">
          <h2 className="font-heading text-base font-bold text-heading uppercase tracking-wider">My Courses</h2>
          <Link href="/dashboard/courses" className="text-xs font-heading font-bold text-primary hover:underline flex items-center gap-1">
            View all <RiArrowRightLine />
          </Link>
        </div>
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2].map(i => (
              <div key={i} className="border border-border p-5 flex gap-4 rounded-md animate-pulse bg-card">
                <div className="w-[68px] h-[68px] rounded-full bg-muted shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="border border-dashed border-border p-10 text-center rounded-md bg-card">
            <RiBookOpenLine className="text-4xl text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground mb-4 font-sans">You haven&apos;t enrolled in any courses yet.</p>
            <Link href="/courses" className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-primary-foreground text-xs font-heading font-bold hover:opacity-90 transition-opacity">
              Browse Courses <RiArrowRightLine />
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
