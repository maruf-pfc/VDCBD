"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as zod from "zod";
import {
  RiArrowLeftLine,
  RiGraduationCapLine,
  RiPlayCircleLine,
  RiTimeLine,
  RiUserLine,
  RiCheckboxCircleLine,
  RiLinkM,
  RiFileTextLine,
  RiLockLine,
  RiCloseLine,
  RiShieldCheckLine,
  RiStarFill,
  RiStarLine
} from "react-icons/ri";
import { courseService } from "@/services/course.service";
import { paymentService } from "@/services/progress.service";
import { useAuthStore } from "@/stores/auth.store";
import { VideoPlayer } from "@/components/video-player";
import { useTranslation } from "@/hooks/useTranslation";

// Helper to generate schema based on current language
const getEnrollmentSchema = (lang: string) => zod.object({
  paymentMethod: zod.enum(["bKash", "Nagad", "Rocket", "Bank Transfer", "SSLCommerz"]),
  phoneNumber: zod.string().optional(),
  transactionId: zod.string().optional()
}).refine((data) => {
  if (data.paymentMethod !== "SSLCommerz") {
    return data.phoneNumber && /^01[3-9]\d{8}$/.test(data.phoneNumber);
  }
  return true;
}, {
  message: lang === "en" ? "Please enter a valid BD phone number (e.g. 01XXXXXXXXX)." : "অনুগ্রহ করে একটি সঠিক মোবাইল নম্বর দিন (যেমন: ০১XXXXXXXXX)।",
  path: ["phoneNumber"]
}).refine((data) => {
  if (data.paymentMethod !== "SSLCommerz") {
    return data.transactionId && data.transactionId.trim().length >= 6;
  }
  return true;
}, {
  message: lang === "en" ? "Please enter a valid Transaction ID (min 6 chars)." : "অনুগ্রহ করে সঠিক ট্রানজেকশন আইডি দিন (কমপক্ষে ৬ অক্ষর)।",
  path: ["transactionId"]
});

type EnrollmentFormData = {
  paymentMethod: "bKash" | "Nagad" | "Rocket" | "Bank Transfer" | "SSLCommerz";
  phoneNumber?: string;
  transactionId?: string;
};

function formatDuration(seconds: number, lang: string) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (lang === "en") {
    return m > 0 ? `${m}m${s > 0 ? ` ${s}s` : ""}` : `${s}s`;
  } else {
    return m > 0 ? `${m}মি.${s > 0 ? ` ${s}সে.` : ""}` : `${s}সে.`;
  }
}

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

export default function CourseDetailClient({ id, initialCourse }: { id: string; initialCourse: any }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, user } = useAuthStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewLesson, setPreviewLesson] = useState<any | null>(null);
  const { t, language } = useTranslation();

  const { data: courseData, isLoading } = useQuery({
    queryKey: ["course", id],
    queryFn: () => courseService.getById(id),
    initialData: initialCourse ? { success: true, message: "Loaded", data: initialCourse } : undefined,
    enabled: !!id,
  });

  const { data: modulesData } = useQuery({
    queryKey: ["course-modules", id],
    queryFn: () => courseService.getModules(id),
    enabled: !!id,
  });

  const { data: feedbacksData } = useQuery({
    queryKey: ["course-feedbacks", id],
    queryFn: () => courseService.getPublicFeedbacks(id),
    enabled: !!id,
  });

  const { data: enrolledData } = useQuery({
    queryKey: ["enrolled-courses"],
    queryFn: () => courseService.getEnrolled(),
    enabled: isAuthenticated,
  });
  const isEnrolled = isAuthenticated && (enrolledData?.data ?? []).some((item) => item.id === id);
  const feedbacks = feedbacksData?.data ?? [];
  const course = courseData?.data;
  const modules = modulesData?.data ?? [];
  const totalLessons = modules.reduce((s, m) => s + m.videoLessons.length, 0);
  const totalDuration = modules.reduce((s, m) => s + m.videoLessons.reduce((a, v) => a + v.durationInSeconds, 0), 0);

  const formatDurationText = (totalSeconds: number): string => {
    const totalMinutes = Math.round(totalSeconds / 60);
    if (totalMinutes <= 0) return language === "en" ? "0m content" : "০ মিনিট কন্টেন্ট";

    const days = Math.floor(totalMinutes / (24 * 60));
    const remainingMinutesAfterDays = totalMinutes % (24 * 60);
    const hours = Math.floor(remainingMinutesAfterDays / 60);
    const minutes = remainingMinutesAfterDays % 60;

    const parts = [];
    if (language === "en") {
      if (days > 0) parts.push(`${days}d`);
      if (hours > 0) parts.push(`${hours}h`);
      if (minutes > 0) parts.push(`${minutes}m`);
      return parts.join(" ") + " content";
    } else {
      if (days > 0) parts.push(`${days} দিন`);
      if (hours > 0) parts.push(`${hours} ঘণ্টা`);
      if (minutes > 0) parts.push(`${minutes} মিনিট`);
      return parts.join(" ") + " কন্টেন্ট";
    }
  };

  const schema = getEnrollmentSchema(language);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors }
  } = useForm<EnrollmentFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      paymentMethod: "SSLCommerz",
      phoneNumber: "",
      transactionId: ""
    }
  });

  const selectedPaymentMethod = watch("paymentMethod");

  // Keep Zod resolver updated when language changes
  useEffect(() => {
    reset(undefined, { keepValues: true });
  }, [language, reset]);

  const enrollMutation = useMutation({
    onMutate: () => {
      // Clear errors
    },
    mutationFn: async (formData: EnrollmentFormData) => {
      if (course?.price === 0) {
        return paymentService.requestEnrollment({
          courseId: id, paymentMethod: "Free", phoneNumber: "", transactionId: "", amount: 0
        });
      }
      if (formData.paymentMethod === "SSLCommerz") {
        return paymentService.initiateSSLCommerz(id);
      } else {
        return paymentService.requestEnrollment({
          courseId: id,
          paymentMethod: formData.paymentMethod,
          phoneNumber: formData.phoneNumber ?? "",
          transactionId: formData.transactionId ?? "",
          amount: course?.price || 0
        });
      }
    },
    onSuccess: (res) => {
      const gatewayUrl = (res.data as { gatewayPageURL?: string } | undefined)?.gatewayPageURL;
      if (gatewayUrl) {
        toast.success(language === "en" ? "Redirecting to SSLCommerz payment gateway..." : "অনলাইন পেমেন্ট গেটওয়েতে পাঠানো হচ্ছে...");
        window.location.href = gatewayUrl;
      } else {
        toast.success(
          language === "en"
            ? (res.message || "Enrollment request submitted successfully!")
            : "এনরোলমেন্টের আবেদন সফলভাবে জমা হয়েছে!"
        );
        setIsModalOpen(false);
        reset();
        refreshEnrollmentQueries();
        router.push("/dashboard");
      }
    },
    onError: (err: Error) => {
      toast.error(err.message);
    }
  });

  const refreshEnrollmentQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ["enrolled-courses"] });
    void queryClient.invalidateQueries({ queryKey: ["course-modules", id] });
  };

  const handleEnrollClick = () => {
    if (isEnrolled) { router.push(`/learn/${id}`); return; }
    if (!isAuthenticated) {
      toast.info(language === "en" ? "Please log in to enroll." : "এনরোল করতে অনুগ্রহ করে লগইন করুন।");
      router.push("/auth/login");
      return;
    }
    setIsModalOpen(true);
  };

  const onSubmit = (data: EnrollmentFormData) => {
    enrollMutation.mutate(data);
  };

  if (isLoading && !course) {
    return (
      <div className="min-h-screen pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-pulse">
        <div className="h-6 w-48 bg-muted/40 rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-4">
            <div className="h-12 w-3/4 bg-muted/30 rounded-xl" />
            <div className="h-20 w-full bg-muted/20 rounded-xl" />
          </div>
          <div className="h-80 bg-muted/20 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center text-center px-4 bg-background">
        <h2 className="font-heading text-xl font-bold mb-2 text-heading">
          {language === "en" ? "Training Program Not Found" : "কোর্সটি খুঁজে পাওয়া যায়নি"}
        </h2>
        <Link href="/courses" className="inline-flex items-center gap-2 text-primary hover:underline font-heading font-bold text-xs uppercase cursor-pointer">
          <RiArrowLeftLine /> {language === "en" ? "Back to Academy" : "একাডেমিতে ফিরে যান"}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 bg-background text-foreground">
      <div
        className="border-b border-border"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 50% -10%, hsl(var(--primary)/0.08), transparent)"
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-muted-foreground hover:text-foreground mb-6 transition-colors uppercase tracking-wider cursor-pointer"
          >
            <RiArrowLeftLine /> {language === "en" ? "All Academy Courses" : "সকল একাডেমি কোর্সসমূহ"}
          </Link>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2 space-y-5">
              <span className="badge-engineering">
                {language === "en" ? "VDCBD Professional Training" : "ভিডিসিবিডি প্রফেশনাল ট্রেনিং"}
              </span>
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-heading text-balance">
                {course.title}
              </h1>
              <p className="text-muted-foreground text-base sm:text-lg leading-relaxed font-sans text-pretty">{course.description}</p>
              <div className="flex flex-wrap gap-4 pt-2 text-sm text-muted-foreground font-mono tabular-nums">
                <span className="flex items-center gap-1.5 font-semibold">
                  <RiUserLine className="text-primary text-base" />
                  {course.instructorName ?? (language === "en" ? "Victory Design & Construction Team" : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন টিম")}
                </span>
                <span className="flex items-center gap-1.5 font-semibold">
                  <RiPlayCircleLine className="text-primary text-base" />
                  {language === "en" ? `${totalLessons} lessons` : `${totalLessons}টি লেসন`}
                </span>
                <span className="flex items-center gap-1.5 font-semibold">
                  <RiTimeLine className="text-primary text-base" />
                  {formatDurationText(totalDuration)}
                </span>
                <span className="flex items-center gap-1.5 font-semibold">
                  <RiCheckboxCircleLine className="text-primary text-base" />
                  {language === "en" ? "Certificate included" : "সার্টিফিকেট অন্তর্ভুক্ত"}
                </span>
              </div>
            </div>
            <div>
              <div className="technical-card rounded-xl bg-card p-6 space-y-4 sticky top-24 overflow-hidden blueprint-corners">
                <div className="blueprint-corners-inner" />
                <div className="h-40 -mx-6 -mt-6 relative overflow-hidden bg-muted">
                  <img
                    src={getCourseImage(course.title)}
                    alt={course.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/10" />
                </div>
                <div className="text-xs font-medium text-muted-foreground">
                  {language === "en" ? "Enrollment fee" : "এনরোলমেন্ট ফি"}
                </div>
                <div className="text-3xl font-heading font-bold text-primary font-mono tabular-nums">
                  {course.price === 0 ? (language === "en" ? "Free" : "ফ্রি") : formatPrice(course.price)}
                </div>
                <button
                  onClick={handleEnrollClick}
                  className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/95 transition-all active:scale-[0.98] cursor-pointer shadow-sm"
                >
                  {isEnrolled ? (language === "en" ? "Continue Learning" : "শিখতে থাকুন") : (language === "en" ? "Enroll Now" : "এনরোল করুন")}
                </button>
                <ul className="space-y-3 text-sm text-muted-foreground pt-2 font-sans">
                  {[
                    language === "en" ? `${totalLessons} video lessons` : `${totalLessons}টি ভিডিও লেসন`,
                    formatDurationText(totalDuration),
                    language === "en" ? "Practical resource templates" : "প্র্যাকটিক্যাল রিসোর্স টেমপ্লেট",
                    language === "en" ? "Official Training Certificate" : "অফিশিয়াল ট্রেনিং সার্টিফিকেট",
                    language === "en" ? "Lifetime classroom access" : "লাইফটাইম অ্যাক্সেস"
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <RiCheckboxCircleLine className="text-primary shrink-0 text-base" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="font-heading text-lg font-bold text-heading uppercase tracking-wider mb-8 border-b border-border/80 pb-2">
          {language === "en" ? "Training Syllabus" : "ট্রেনিং সিলেবাস"}
        </h2>
        {modules.length === 0 ? (
          <div className="border border-border/85 bg-card p-12 text-center text-muted-foreground rounded-md blueprint-corners">
            <div className="blueprint-corners-inner" />
            <RiGraduationCapLine className="text-4xl mx-auto mb-3 opacity-30 animate-pulse text-primary" />
            <p className="font-heading font-bold text-sm">
              {language === "en" ? "Curriculum structure is currently being updated." : "সিলেবাসের কাজ চলমান রয়েছে।"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {modules.map((module, idx) => (
              <div
                key={module.id}
                className="technical-card rounded-md bg-card overflow-hidden blueprint-corners"
              >
                <div className="blueprint-corners-inner" />
                <div className="flex items-center justify-between px-6 py-4 bg-muted/20 border-b border-border/60">
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded bg-primary/10 text-primary text-xs font-mono font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-sm text-heading">{module.title}</h3>
                      {module.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 font-sans">{module.description}</p>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground font-mono font-bold shrink-0 ml-4">
                    {module.videoLessons.length} {language === "en" ? "lesson" : "লেসন"}{language === "en" && module.videoLessons.length !== 1 ? "s" : ""}
                  </span>
                </div>
                {module.videoLessons.length > 0 && (
                  <ul className="divide-y divide-border/40">
                    {module.videoLessons.map((lesson) => {
                      const isFreePreview = idx === 0 && !!lesson.videoUrl;
                      return (
                        <li
                          key={lesson.id}
                          onClick={() => {
                            if (isFreePreview) {
                              setPreviewLesson(lesson);
                            }
                          }}
                          className={`flex items-center justify-between px-6 py-3 hover:bg-muted/10 transition-colors ${
                            isFreePreview ? "cursor-pointer group" : ""
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {isFreePreview ? (
                              <RiPlayCircleLine className="text-primary text-base shrink-0 group-hover:scale-110 transition-transform" />
                            ) : (
                              <RiLockLine className="text-muted-foreground/50 text-sm shrink-0" />
                            )}
                            <span className={`text-xs font-sans text-foreground font-medium ${
                              isFreePreview ? "group-hover:text-primary transition-colors" : ""
                            }`}>
                              {lesson.title}
                            </span>
                            {isFreePreview && (
                              <span className="px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[9px] font-mono font-bold uppercase tracking-wider ml-1">
                                {language === "en" ? "Free Preview" : "ফ্রি প্রিভিউ"}
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground font-mono shrink-0 ml-4">
                            {formatDuration(lesson.durationInSeconds, language)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {module.resourceLinks.length > 0 && (
                  <div className="px-6 py-3.5 border-t border-border bg-muted/10">
                    <p className="text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-2.5">
                      {language === "en" ? "Learning Resources" : "লার্নিং রিসোর্সসমূহ"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {module.resourceLinks.map((r) => (
                        <span
                          key={r.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-border/80 bg-background text-[11px] text-muted-foreground font-sans font-medium"
                        >
                          {r.type === "PDF" ? (
                            <RiFileTextLine className="text-primary text-xs" />
                          ) : (
                            <RiLinkM className="text-primary text-xs" />
                          )}
                          {r.title}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Course Reviews */}
      {feedbacks.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-border mt-8">
          <div className="max-w-3xl space-y-8">
            <div>
              <p className="text-primary text-xs font-mono font-bold uppercase tracking-wider mb-2">
                {language === "en" ? "Student Feedback" : "শিক্ষার্থীদের মতামত"}
              </p>
              <h2 className="font-heading text-lg font-bold text-heading uppercase tracking-wider">
                {language === "en" ? "Reviews & Experiences" : "রিভিউ ও অভিজ্ঞতা"}
              </h2>
            </div>
            
            <div className="space-y-6">
              {feedbacks.map((f) => (
                <div key={f.id} className="technical-card rounded-md bg-card p-6 space-y-4 blueprint-corners">
                  <div className="blueprint-corners-inner" />
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-primary/10 text-primary flex items-center justify-center font-heading font-bold text-sm">
                        {f.userFullName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-heading font-bold text-sm text-heading">{f.userFullName}</h4>
                        <p className="text-[10px] text-muted-foreground font-mono">{new Date(f.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <RiStarFill
                          key={star}
                          className={`text-sm ${
                            star <= f.rating ? "text-amber-500" : "text-muted-foreground/20"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed font-sans text-pretty">
                    &quot;{f.comment}&quot;
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Manual Payment/Enrollment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg bg-card rounded-lg border border-border p-6 sm:p-8 my-8 max-h-[90vh] overflow-y-auto blueprint-corners">
            <div className="blueprint-corners-inner" />
            {/* Close Button */}
            <button
              onClick={() => {
                setIsModalOpen(false);
                reset();
              }}
              className="absolute right-4 top-4 p-1.5 rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <RiCloseLine className="text-xl" />
            </button>

            {/* Modal Header */}
            <div className="mb-6 space-y-2 pr-6">
              <h3 className="font-heading font-bold text-base text-heading">
                {course.price === 0 
                  ? (language === "en" ? "Free Course Enrollment" : "ফ্রি কোর্সে এনরোলমেন্ট") 
                  : (language === "en" ? "Request Course Enrollment" : "কোর্সে এনরোলমেন্টের আবেদন")}
              </h3>
              <p className="text-xs text-muted-foreground font-sans">
                {course.price === 0 ? (
                  language === "en" ? (
                    <>You are about to enroll in the free course <span className="font-semibold text-foreground">{course.title}</span>.</>
                  ) : (
                    <>আপনি ফ্রি কোর্স <span className="font-semibold text-foreground">{course.title}</span>-এ এনরোল করছেন।</>
                  )
                ) : (
                  language === "en" ? (
                    <>To enroll in <span className="font-semibold text-foreground">{course.title}</span>, please pay the course fee online or manually and submit your details.</>
                  ) : (
                    <>কোর্স <span className="font-semibold text-foreground">{course.title}</span>-এ যুক্ত হতে ফি পরিশোধ করুন এবং নিচে সঠিক তথ্য সাবমিট করুন।</>
                  )
                )}
              </p>
            </div>

            {/* Payment Guidelines */}
            {course.price > 0 && (
              <div className="p-4 rounded bg-primary/[0.03] border border-primary/20 space-y-3 mb-6">
                <h4 className="text-xs font-heading font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider">
                  <RiShieldCheckLine className="text-base" />
                  {language === "en" ? "Manual Payment Guidelines" : "ম্যানুয়াল পেমেন্ট নির্দেশিকা"}
                </h4>
                <p className="text-xs leading-relaxed text-muted-foreground font-sans">
                  {language === "en" 
                    ? <>Please send exactly <span className="font-bold text-foreground font-mono">{formatPrice(course.price)}</span> to any of our official payment accounts below:</>
                    : <>অনুগ্রহ করে মোট <span className="font-bold text-foreground font-mono">{formatPrice(course.price)}</span> নিচের যেকোনো একটি পার্সোনাল/মার্চেন্ট নম্বরে পেমেন্ট করুন:</>}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded border border-border bg-background">
                    <p className="font-bold text-foreground">bKash (Merchant)</p>
                    <p className="text-muted-foreground font-bold">01779481486</p>
                  </div>
                  <div className="p-2.5 rounded border border-border bg-background">
                    <p className="font-bold text-foreground">Nagad (Personal)</p>
                    <p className="text-muted-foreground font-bold">01868785980</p>
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground font-sans">
                  {language === "en" 
                    ? "* For Rocket or Bank Transfer, please contact support at +8801779481486." 
                    : "* রকেট বা ব্যাংক ট্রান্সফারের জন্য অনুগ্রহ করে সাপোর্ট নম্বরে (+৮৮০১৭৭৯৪৮১৪৮৬) যোগাযোগ করুন।"}
                </p>
              </div>
            )}

            {/* Free Course Guidelines */}
            {course.price === 0 && (
              <div className="p-4 rounded bg-green-500/[0.03] border border-green-500/20 text-xs text-muted-foreground leading-relaxed mb-6 font-sans">
                <p className="font-semibold text-green-600 mb-1">🎁 {language === "en" ? "Free Course Enrollment" : "ফ্রি কোর্স এনরোলমেন্ট"}</p>
                {language === "en" 
                  ? "This training program is completely free of charge. Click the button below to confirm your enrollment and start learning instantly."
                  : "এই কোর্সটি সম্পূর্ণ বিনামূল্যে প্রদান করা হচ্ছে। অবিলম্বে শেখা শুরু করতে নিচের বাটনে ক্লিক করে কনফার্ম করুন।"}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    {language === "en" ? "Student Name" : "শিক্ষার্থীর নাম"}
                  </label>
                  <input
                    type="text"
                    disabled
                    value={user?.fullName || ""}
                    className="w-full px-3 py-2 rounded border border-border/80 bg-muted/30 text-muted-foreground font-medium text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    {language === "en" ? "Email Address" : "ইমেইল ঠিকানা"}
                  </label>
                  <input
                    type="text"
                    disabled
                    value={user?.email || ""}
                    className="w-full px-3 py-2 rounded border border-border/80 bg-muted/30 text-muted-foreground font-medium text-xs focus:outline-none"
                  />
                </div>
              </div>

              {course.price > 0 && (
                <>
                  {/* Payment Method Selector */}
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                      {language === "en" ? "Select Payment Method" : "পেমেন্ট মাধ্যম নির্বাচন করুন"}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {[
                        { id: "SSLCommerz", label: language === "en" ? "Online" : "অনলাইন", logo: "/payments/sslcommerz.png", isBanner: true },
                        { id: "bKash", label: "bKash", logo: "/payments/bkash.png" },
                        { id: "Nagad", label: "Nagad", logo: "/payments/nagad.png" },
                        { id: "Rocket", label: "Rocket", logo: "/payments/rocket.png" },
                        { id: "Bank Transfer", label: language === "en" ? "Bank" : "ব্যাংক", icon: true }
                      ].map((item) => (
                        <button
                          type="button"
                          key={item.id}
                          onClick={() => setValue("paymentMethod", item.id as any)}
                          className={`py-2 px-1.5 rounded-lg border text-center font-heading font-bold text-[11px] transition-all flex flex-col items-center justify-center gap-1 cursor-pointer min-h-[58px] ${
                            selectedPaymentMethod === item.id
                              ? "border-primary bg-primary/10 text-primary shadow-xs"
                              : "border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                          }`}
                        >
                          {item.logo ? (
                            <img
                              src={item.logo}
                              alt={item.id}
                              className={item.isBanner ? "h-4 w-auto object-contain" : "w-5 h-5 object-contain"}
                            />
                          ) : (
                            <svg viewBox="0 0 24 24" className="w-5 h-5 text-current" fill="currentColor">
                              <path d="M12 2L2 7v2h20V7L12 2zm-8 8v8h2v-8H4zm5 0v8h2v-8H9zm5 0v8h2v-8h-2zm5 0v8h2v-8h-2zM2 20v2h20v-2H2z" />
                            </svg>
                          )}
                          <span className="text-[10px] leading-none">{item.label}</span>
                        </button>
                      ))}
                    </div>
                    {errors.paymentMethod && (
                      <p className="text-xs text-red-500 mt-1 font-sans">{errors.paymentMethod.message}</p>
                    )}
                  </div>

                  {selectedPaymentMethod === "SSLCommerz" ? (
                    <div className="p-4 rounded bg-primary/[0.03] border border-primary/20 text-xs text-muted-foreground leading-relaxed font-sans">
                      <p className="font-semibold text-primary mb-1">💳 {language === "en" ? "Online Payment (SSLCommerz Gateway)" : "অনলাইন পেমেন্ট (SSLCommerz গেটওয়ে)"}</p>
                      {language === "en" 
                        ? "You will be securely redirected to the SSLCommerz gateway. You can pay using local debit/credit cards, mobile banking (bKash, Nagad, Rocket), or internet banking."
                        : "আপনাকে সুরক্ষিতভাবে SSLCommerz পেমেন্ট গেটওয়েতে পাঠানো হবে। আপনি ডেবিট/ক্রেডিট কার্ড, মোবাইল ব্যাংকিং (বিকাশ, নগদ, রকেট) বা ইন্টারনেট ব্যাংকিংয়ের মাধ্যমে পরিশোধ করতে পারবেন।"}
                    </div>
                  ) : (
                    <>
                      {/* Phone/Account Number */}
                      <div>
                        <label className="block text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-1">
                          {language === "en" ? "Sender Phone / Account Number" : "প্রেরকের ফোন / অ্যাকাউন্ট নম্বর"}
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 017XXXXXXXX"
                          {...register("phoneNumber")}
                          className="w-full px-3 py-2 rounded border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary/25 focus:border-primary transition-all text-xs font-mono"
                        />
                        {errors.phoneNumber && (
                          <p className="text-xs text-red-500 mt-1 font-sans">{errors.phoneNumber.message}</p>
                        )}
                      </div>

                      {/* Transaction ID */}
                      <div>
                        <label className="block text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-1">
                          {language === "en" ? "Transaction ID (TxnID)" : "ট্রানজেকশন আইডি (TxnID)"}
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 8K39JD82"
                          {...register("transactionId")}
                          className="w-full px-3 py-2 rounded border border-border/80 bg-background focus:outline-none focus:ring-1 focus:ring-primary/25 focus:border-primary transition-all text-xs font-mono uppercase"
                        />
                        {errors.transactionId && (
                          <p className="text-xs text-red-500 mt-1 font-sans">{errors.transactionId.message}</p>
                        )}
                      </div>
                    </>
                  )}
                </>
              )}

              {/* Submit Button */}
              <div className="pt-2">
                {course.price === 0 ? (
                  <button
                    type="button"
                    onClick={() => enrollMutation.mutate({ paymentMethod: "SSLCommerz" })}
                    disabled={enrollMutation.isPending}
                    className="w-full py-3 rounded bg-primary text-primary-foreground font-heading font-bold text-xs hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
                  >
                    {enrollMutation.isPending 
                      ? (language === "en" ? "Enrolling..." : "যুক্ত করা হচ্ছে...") 
                      : (language === "en" ? "Confirm Free Enrollment" : "ফ্রি এনরোলমেন্ট নিশ্চিত করুন")}
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={enrollMutation.isPending}
                    className="w-full py-3 rounded bg-primary text-primary-foreground font-heading font-bold text-xs hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
                  >
                    {enrollMutation.isPending
                      ? (selectedPaymentMethod === "SSLCommerz" 
                          ? (language === "en" ? "Redirecting..." : "অনলাইন গেটওয়েতে পাঠানো হচ্ছে...") 
                          : (language === "en" ? "Submitting Request..." : "আবেদন সাবমিট করা হচ্ছে..."))
                      : (selectedPaymentMethod === "SSLCommerz" 
                          ? (language === "en" ? "Pay and Enroll Online" : "অনলাইন ফি পরিশোধ ও এনরোল") 
                          : (language === "en" ? "Submit Enrollment Request" : "আবেদন সাবমিট করুন"))}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Video Preview Modal */}
      {previewLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-4xl bg-card rounded-2xl border border-border shadow-2xl overflow-hidden flex flex-col blueprint-corners">
            <div className="blueprint-corners-inner" />
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border bg-background">
              <div>
                <span className="text-[10px] font-bold text-primary uppercase tracking-widest">
                  {language === "en" ? "Free Preview Lesson" : "ফ্রি প্রিভিউ লেসন"}
                </span>
                <h3 className="font-heading font-bold text-sm text-heading">{previewLesson.title}</h3>
              </div>
              <button
                onClick={() => setPreviewLesson(null)}
                className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <RiCloseLine className="text-xl" />
              </button>
            </div>
            
            {/* Secure Video Container */}
            <div className="aspect-video bg-black relative">
              <VideoPlayer videoUrl={previewLesson.videoUrl} title={previewLesson.title} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
