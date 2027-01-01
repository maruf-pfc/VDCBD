"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  RiArrowLeftLine,
  RiPlayCircleLine,
  RiCheckboxCircleLine,
  RiCheckboxBlankCircleLine,
  RiLinkM,
  RiMedalLine,
  RiArrowRightLine,
  RiStarFill,
  RiStarLine,
  RiCloseLine,
  RiLockLine,
} from "react-icons/ri";
import { courseService } from "@/services/course.service";
import { progressService } from "@/services/progress.service";
import { VideoPlayer } from "@/components/video-player";
import { useTranslation } from "@/hooks/useTranslation";

export default function LearnPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { language } = useTranslation();

  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  
  // Feedback states
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const submitFeedbackMutation = useMutation({
    mutationFn: (data: { rating: number; comment: string }) =>
      courseService.submitFeedback({
        courseId,
        rating: data.rating,
        comment: data.comment,
      }),
    onSuccess: (res) => {
      toast.success(language === "en" ? (res.message || "Thank you! Your feedback is pending verification.") : "ধন্যবাদ! আপনার মতামতটি জমা নেওয়া হয়েছে এবং পর্যালোচনার অপেক্ষায় রয়েছে।");
      setIsFeedbackModalOpen(false);
      setComment("");
      setRating(5);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to submit feedback");
    },
  });

  // Fetch Course details
  const { data: courseRes, isLoading: courseLoading, isError: courseError } = useQuery({
    queryKey: ["course", courseId],
    queryFn: () => courseService.getById(courseId),
    enabled: !!courseId,
  });

  // Fetch Modules + Lessons
  const { data: modulesRes, isLoading: modulesLoading, isError: modulesError } = useQuery({
    queryKey: ["course-modules", courseId],
    queryFn: () => courseService.getModules(courseId),
    enabled: !!courseId,
  });

  // Fetch Live Progress
  const { data: progressRes, isLoading: progressLoading } = useQuery({
    queryKey: ["progress", courseId],
    queryFn: () => progressService.getCourseProgress(courseId),
    enabled: !!courseId,
  });

  const { data: enrolledCoursesRes, isLoading: enrolledLoading, isError: enrolledError } = useQuery({
    queryKey: ["enrolled-courses"],
    queryFn: () => courseService.getEnrolled(),
  });

  const course = courseRes?.data;
  const modules = modulesRes?.data ?? [];
  const progress = progressRes?.data;
  const enrolledCourses = enrolledCoursesRes?.data ?? [];
  const isEnrolled = enrolledCourses.some((c: any) => c.id === courseId);

  // Flatten lessons for navigation
  const allLessons = modules.flatMap((m) => m.videoLessons).filter((lesson) => !!lesson.videoUrl);
  const activeLesson = allLessons.find((l) => l.id === activeLessonId) || allLessons[0];
  const activeModule = modules.find((m) => m.videoLessons.some((lesson) => lesson.id === activeLesson?.id));
  const resources = isEnrolled ? (activeModule?.resourceLinks ?? []).filter((resource) => /^https?:\/\//i.test(resource.url)) : [];

  // Set initial active lesson
  useEffect(() => {
    if (allLessons.length > 0 && !activeLessonId) {
      setActiveLessonId(allLessons[0].id);
    }
  }, [allLessons, activeLessonId]);

  // Mutation to mark lesson completed
  const completeMutation = useMutation({
    mutationFn: (lessonId: string) => progressService.markComplete(lessonId),
    onSuccess: (res) => {
      toast.success(language === "en" ? "Progress saved!" : "অগ্রগতি সংরক্ষিত হয়েছে!");
      queryClient.invalidateQueries({ queryKey: ["progress", courseId] });
      queryClient.invalidateQueries({ queryKey: ["certificate", courseId] });
    },
    onError: (err: Error) => {
      toast.error(language === "en" ? (err.message || "Failed to save progress") : "অগ্রগতি সংরক্ষণ করা সম্ভব হয়নি");
    },
  });

  if (courseLoading || modulesLoading || progressLoading || enrolledLoading) {
    return (
      <div className="min-h-screen bg-background p-6 space-y-6 animate-pulse">
        <div className="h-10 bg-muted/30 rounded-xl max-w-sm" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 aspect-video bg-muted/20 rounded-2xl border border-border/50" />
          <div className="lg:col-span-4 h-[450px] bg-muted/20 rounded-2xl border border-border/50" />
        </div>
      </div>
    );
  }

  if (courseError || modulesError || enrolledError) {
    return <div role="alert" className="p-6 text-center space-y-4">
      <p>{language === "en" ? "Unable to load the classroom. Please try again." : "ক্লাসরুম লোড করা যায়নি। আবার চেষ্টা করুন।"}</p>
      <button className="px-4 py-2 rounded border border-border" onClick={() => queryClient.refetchQueries({ type: "active" })}>{language === "en" ? "Retry" : "আবার চেষ্টা করুন"}</button>
    </div>;
  }

  if (!course) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-center px-4">
        <h2 className="text-base font-bold font-heading text-heading uppercase tracking-wider mb-2">
          {language === "en" ? "Classroom Not Found" : "ক্লাসরুম খুঁজে পাওয়া যায়নি"}
        </h2>
        <Link href="/dashboard" className="text-xs font-heading font-bold text-primary hover:underline flex items-center gap-1.5 uppercase tracking-wider">
          <RiArrowLeftLine /> {language === "en" ? "Back to Dashboard" : "ড্যাশবোর্ডে ফিরে যান"}
        </Link>
      </div>
    );
  }

  // Find if active lesson is completed
  const completedLessonIds = progress?.completedLessonIds || [];
  const isLessonCompleted = activeLesson ? completedLessonIds.includes(activeLesson.id) : false;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <title>{course.title} | {language === "en" ? "Classroom Player" : "ক্লাসরুম প্লেয়ার"}</title>
      
      {/* Header Bar */}
      <header className="min-h-16 border-b border-border bg-card px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 z-30 shrink-0 sticky top-0 blueprint-corners">
        <div className="blueprint-corners-inner" />
        <div className="min-w-0 flex-1 flex items-center gap-2 sm:gap-4 relative z-10">
          <Link href="/dashboard" aria-label={language === "en" ? "Back to dashboard" : "ড্যাশবোর্ডে ফিরে যান"} className="shrink-0 p-2 rounded border border-border hover:bg-muted transition-colors text-muted-foreground hover:text-foreground cursor-pointer bg-background">
            <RiArrowLeftLine className="text-base" />
          </Link>
          <div className="min-w-0">
            <h1 className="font-heading font-bold text-xs sm:text-sm truncate uppercase tracking-wider text-heading">{course.title}</h1>
            <p className="text-[10px] font-mono text-muted-foreground hidden sm:block uppercase tracking-wider">
              {language === "en" ? "Learning Dashboard" : "লার্নিং ড্যাশবোর্ড"}
            </p>
          </div>
        </div>

        {/* Progress Bar & Actions */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-4 relative z-10">
          <div className="hidden md:flex flex-col items-end gap-1">
            <span className="text-[10px] font-mono font-bold text-heading">
              {Math.round(progress?.progressPercentage ?? 0)}% {language === "en" ? "Complete" : "সম্পন্ন"}
            </span>
            <div className="w-32 h-1 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${progress?.progressPercentage ?? 0}%` }}
              />
            </div>
          </div>

          {progress?.isCourseCompleted ? (
            <Link
              href="/dashboard/certificates"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-500 text-white text-[10px] font-heading font-bold uppercase tracking-wider hover:bg-amber-600 transition-colors shadow-sm animate-bounce cursor-pointer"
            >
              <RiMedalLine className="text-xs" /> {language === "en" ? "Claim Certificate" : "সার্টিফিকেট দাবি করুন"}
            </Link>
          ) : (
            <div className="text-[10px] font-mono text-muted-foreground border border-border px-2.5 py-1 rounded bg-muted/40 font-bold uppercase tracking-wider">
              {progress?.completedLessons}/{progress?.totalLessons} {language === "en" ? "Completed" : "সম্পন্ন"}
            </div>
          )}

          <button
            onClick={() => setIsFeedbackModalOpen(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-border bg-card hover:bg-muted text-[10px] font-heading font-bold uppercase tracking-wider text-foreground transition-all shadow-sm shrink-0 cursor-pointer"
          >
            <RiStarFill className="text-amber-500 text-xs" /> {language === "en" ? "Feedback" : "মতামত দিন"}
          </button>
        </div>
      </header>

      {/* Main split dashboard layout */}
      {!isEnrolled && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-600 shrink-0 z-10 blueprint-corners">
          <div className="blueprint-corners-inner" />
          <div className="flex items-center gap-2 text-xs font-sans relative z-10">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
            <span>
              <strong>{language === "en" ? "Preview Mode:" : "প্রিভিউ মোড:"}</strong>{" "}
              {language === "en" 
                ? "You are viewing the free 1st module. To unlock the entire curriculum, track progress, and earn certificates, please enroll."
                : "আপনি প্রথম ফ্রী মডিউলটি দেখছেন। সম্পূর্ণ কোর্সটি আনলক করতে ও সার্টিফিকেট অর্জন করতে এনরোল করুন।"}
            </span>
          </div>
          <Link
            href={`/courses/${courseId}`}
            className="text-[10px] font-heading font-bold uppercase tracking-wider px-3.5 py-1.5 rounded bg-amber-500 text-white hover:bg-amber-600 transition-colors w-fit shadow-sm shrink-0 relative z-10 cursor-pointer"
          >
            {language === "en" ? "Enroll Now" : "এখনই এনরোল করুন"}
          </Link>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden min-h-0">
        
        {/* Left: Video Player & Details */}
        <div className="flex-1 min-w-0 lg:overflow-y-auto p-3 sm:p-6 space-y-6">
          {activeLesson ? (
            <>
              {/* Premium Video Embed */}
              <VideoPlayer
                key={activeLesson.id}
                videoUrl={activeLesson.videoUrl}
                title={activeLesson.title}
              />

              {/* Title & mark complete button */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
                <div>
                  <span className="text-[10px] font-mono font-bold text-primary uppercase tracking-widest">
                    {language === "en" ? "Lesson" : "লেসন"} {activeLesson.order}
                  </span>
                  <h2 className="text-lg font-bold font-heading text-heading uppercase tracking-wide mt-1">{activeLesson.title}</h2>
                </div>
                {!isEnrolled ? (
                  <Link
                    href={`/courses/${courseId}`}
                    className="px-5 py-2.5 rounded font-heading font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:opacity-90 shadow-sm cursor-pointer"
                  >
                    {language === "en" ? "Enroll to Track Progress" : "এনরোল করতে ক্লিক করুন"}
                  </Link>
                ) : (
                  <button
                    disabled={isLessonCompleted || completeMutation.isPending}
                    onClick={() => completeMutation.mutate(activeLesson.id)}
                    className={`px-5 py-2.5 rounded font-heading font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      isLessonCompleted
                        ? "bg-green-500/10 text-green-600 border border-green-500/20 cursor-default"
                        : "bg-primary text-primary-foreground hover:opacity-90 shadow-sm"
                    }`}
                  >
                    {isLessonCompleted ? (
                      <>
                        <RiCheckboxCircleLine className="text-base" /> {language === "en" ? "Completed" : "সম্পন্ন"}
                      </>
                    ) : completeMutation.isPending ? (
                      language === "en" ? "Saving..." : "সংরক্ষণ হচ্ছে..."
                    ) : (
                      language === "en" ? "Mark as Complete" : "সম্পন্ন চিহ্নিত করুন"
                    )}
                  </button>
                )}
              </div>

              {/* Description & Resources */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-4">
                  <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-heading">
                    {language === "en" ? "About this lesson" : "লেসন সম্পর্কে বিস্তারিত"}
                  </h3>
                  <p className="text-muted-foreground text-xs leading-relaxed font-sans">
                    {activeModule?.description || activeModule?.title}
                  </p>
                </div>

                {/* Resource Materials list */}
                <div className="rounded border border-border p-5 bg-card space-y-4 h-fit blueprint-corners">
                  <div className="blueprint-corners-inner" />
                  <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-heading relative z-10">
                    {language === "en" ? "Downloadable Resources" : "ডাউনলোডযোগ্য রিসোর্স"}
                  </h4>
                  <div className="space-y-2 relative z-10">
                    {resources.length === 0 && <p className="text-xs text-muted-foreground">{language === "en" ? "No resources available." : "কোনো রিসোর্স নেই।"}</p>}
                    {resources.map((res) => (
                      <a key={res.id} href={res.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-2.5 rounded bg-background border border-border hover:border-primary/30 transition-colors group">
                        <div className="flex items-center gap-2 min-w-0">
                          <RiLinkM className="text-primary shrink-0" />
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider truncate group-hover:text-primary transition-colors">{res.title}</span>
                        </div>
                        <RiArrowRightLine className="text-muted-foreground text-xs shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground text-xs font-mono uppercase tracking-wider">
              {language === "en" ? "Please select a lesson to start learning." : "শিখতে শুরু করতে একটি লেসন নির্বাচন করুন।"}
            </div>
          )}
        </div>

        {/* Right: Curriculum Navigation Sidebar */}
        <div className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-border bg-card lg:overflow-y-auto shrink-0 flex flex-col h-auto blueprint-corners">
          <div className="blueprint-corners-inner" />
          <div className="p-4 border-b border-border bg-card shrink-0 relative z-10">
            <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-heading">
              {language === "en" ? "Course Curriculum" : "কোর্স কারিকুলাম"}
            </h3>
            <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">
              {allLessons.length} {language === "en" ? "lessons inside modules" : "টি লেসন মডিউলের অন্তর্ভুক্ত"}
            </p>
          </div>

          <div className="flex-1 divide-y divide-border/60 relative z-10">
            {modules.map((module, mIdx) => (
              <div key={module.id} className="p-4 space-y-3">
                <div className="flex items-start gap-2">
                  <div className="w-5 h-5 rounded bg-primary/10 text-primary text-[10px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {mIdx + 1}
                  </div>
                  <div>
                    <h4 className="font-heading font-bold text-[11px] leading-tight text-heading uppercase tracking-wide">{module.title}</h4>
                    {module.description && <p className="text-[10px] text-muted-foreground leading-normal mt-0.5 font-sans">{module.description}</p>}
                  </div>
                </div>

                <ul className="space-y-1.5 pl-7">
                  {module.videoLessons.map((lesson) => {
                    const isCompleted = completedLessonIds.includes(lesson.id);
                    const isActive = lesson.id === activeLessonId;
                    const isLocked = !isEnrolled && mIdx > 0;

                    return (
                      <li key={lesson.id}>
                        <button
                          onClick={() => {
                            if (isLocked) {
                              toast.info(language === "en" ? "This module is locked. Please enroll to unlock the full course." : "এই মডিউলটি লক করা আছে। সম্পূর্ণ কোর্সটি আনলক করতে অনুগ্রহ করে এনরোল করুন।");
                            } else {
                              setActiveLessonId(lesson.id);
                            }
                          }}
                          className={`w-full text-left p-2.5 rounded text-[10px] font-heading font-bold uppercase tracking-wider flex items-center justify-between gap-3 border transition-all cursor-pointer ${
                            isActive
                              ? "bg-background border-primary text-primary shadow-sm"
                              : isLocked
                              ? "border-transparent text-muted-foreground/30 cursor-not-allowed"
                              : "border-transparent text-muted-foreground hover:text-foreground hover:bg-background/40"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {isLocked ? (
                              <RiLockLine className="text-sm shrink-0" />
                            ) : (
                              <RiPlayCircleLine className="text-sm shrink-0" />
                            )}
                            <span className="truncate">{lesson.title}</span>
                          </div>
                          {isLocked ? null : isCompleted ? (
                            <RiCheckboxCircleLine className="text-green-500 text-sm shrink-0" />
                          ) : (
                            <RiCheckboxBlankCircleLine className="text-muted-foreground/30 text-sm shrink-0" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Feedback Submission Modal */}
      {isFeedbackModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-sm bg-card rounded border border-border shadow-lg p-6 sm:p-8 blueprint-corners">
            <div className="blueprint-corners-inner" />
            
            {/* Close Button */}
            <button
              onClick={() => setIsFeedbackModalOpen(false)}
              className="absolute right-4 top-4 p-1 rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            >
              <RiCloseLine className="text-lg" />
            </button>

            {/* Modal Header */}
            <div className="mb-6 space-y-1 relative z-10">
              <h3 className="font-heading font-bold text-sm text-heading uppercase tracking-wider">
                {language === "en" ? "Course Feedback" : "কোর্স সংক্রান্ত মতামত"}
              </h3>
              <p className="text-[10px] text-muted-foreground font-sans">
                {language === "en" ? "We'd love to hear your thoughts on" : "কোর্সটি সম্পর্কে আপনার মতামত জানান"} <span className="font-bold text-foreground">{course.title}</span>.
              </p>
            </div>

            {/* Star Selector */}
            <div className="space-y-4 relative z-10">
              <div>
                <label className="block text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  {language === "en" ? "Overall Rating" : "সার্বিক রেটিং"}
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="text-xl transition-transform hover:scale-110 cursor-pointer"
                    >
                      {star <= rating ? (
                        <RiStarFill className="text-amber-500" />
                      ) : (
                        <RiStarLine className="text-muted-foreground/30" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Comment text-area */}
              <div>
                <label className="block text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  {language === "en" ? "Your Review / Comment" : "আপনার রিভিউ / মন্তব্য"}
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={language === "en" ? "Share your learning experience..." : "আপনার শেখার অভিজ্ঞতা এখানে শেয়ার করুন..."}
                  rows={4}
                  className="w-full px-3.5 py-2.5 rounded border border-border/80 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-xs resize-none text-foreground"
                />
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  disabled={submitFeedbackMutation.isPending || !comment.trim()}
                  onClick={() => submitFeedbackMutation.mutate({ rating, comment })}
                  className="w-full py-2.5 rounded bg-primary text-primary-foreground font-heading font-bold hover:opacity-90 transition-opacity shadow-sm disabled:opacity-60 text-xs uppercase tracking-wider cursor-pointer"
                >
                  {submitFeedbackMutation.isPending 
                    ? (language === "en" ? "Submitting..." : "জমা দেওয়া হচ্ছে...") 
                    : (language === "en" ? "Submit Review" : "রিভিউ জমা দিন")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
