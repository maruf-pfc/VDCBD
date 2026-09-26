"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  RiBriefcaseLine,
  RiMapPin2Line,
  RiCoinsLine,
  RiArrowLeftLine,
  RiCheckDoubleLine,
  RiShieldUserLine,
  RiExternalLinkLine,
  RiCalendarLine,
} from "react-icons/ri";
import { jobService } from "@/services/job.service";
import { useTranslation } from "@/hooks/useTranslation";
import type { JobResponseDto } from "@/types";

interface JobDetailClientProps {
  id: string;
  initialJob?: JobResponseDto | null;
}

export default function JobDetailClient({ id, initialJob }: JobDetailClientProps) {
  const { language } = useTranslation();

  const { data, isLoading, error } = useQuery({
    queryKey: ["publicJob", id],
    queryFn: () => jobService.getById(id),
    initialData: initialJob ? { success: true, message: "", data: initialJob } : undefined,
    enabled: !!id,
  });

  const job = data?.data ?? initialJob;

  if (isLoading && !job) {
    return (
      <div className="min-h-screen pt-28 pb-20 bg-background text-foreground">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-pulse">
          <div className="h-5 w-36 bg-muted rounded" />
          <div className="rounded-2xl border border-border p-6 sm:p-8 bg-card space-y-6">
            <div className="flex gap-2">
              <div className="h-6 w-20 bg-muted rounded" />
              <div className="h-6 w-20 bg-muted rounded" />
            </div>
            <div className="h-8 w-3/4 bg-muted rounded" />
            <div className="h-4 w-1/2 bg-muted rounded" />
          </div>
          <div className="rounded-2xl border border-border p-6 sm:p-8 bg-card space-y-4">
            <div className="h-5 w-40 bg-muted rounded" />
            <div className="h-4 w-full bg-muted rounded" />
            <div className="h-4 w-5/6 bg-muted rounded" />
            <div className="h-4 w-4/6 bg-muted rounded" />
          </div>
        </div>
      </div>
    );
  }

  if ((error || !job) && !isLoading) {
    return (
      <div className="min-h-screen pt-28 pb-20 flex flex-col items-center justify-center text-center px-4 bg-background">
        <div className="w-16 h-16 rounded-xl bg-destructive/10 flex items-center justify-center mb-4">
          <RiBriefcaseLine className="text-destructive text-3xl" />
        </div>
        <h2 className="font-heading text-lg sm:text-xl font-bold text-heading mb-2">
          {language === "en" ? "Position Not Found" : "বিজ্ঞপ্তিটি খুঁজে পাওয়া যায়নি"}
        </h2>
        <p className="text-muted-foreground text-xs sm:text-sm max-w-sm mb-6 leading-relaxed">
          {language === "en"
            ? "The job opportunity you are looking for may have expired or is no longer available."
            : "আপনি যে চাকরির বিজ্ঞপ্তিটি খুঁজছেন তা হয়তো মেয়াদোত্তীর্ণ হয়েছে বা আর উপলব্ধ নেই।"}
        </p>
        <Link
          href="/career"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-opacity shadow-sm cursor-pointer"
        >
          <RiArrowLeftLine /> {language === "en" ? "Back to All Careers" : "ক্যারিয়ার তালিকায় ফিরে যান"}
        </Link>
      </div>
    );
  }

  if (!job) return null;

  return (
    <div className="min-h-screen pt-28 pb-24 bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Back Link */}
        <Link
          href="/career"
          className="inline-flex items-center gap-2 text-xs font-mono font-bold text-muted-foreground hover:text-primary transition-colors"
        >
          <RiArrowLeftLine /> {language === "en" ? "Back to All Careers" : "ক্যারিয়ার তালিকায় ফিরে যান"}
        </Link>

        {/* Job Header Card */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-5 shadow-sm blueprint-corners relative">
          <div className="blueprint-corners-inner" />
          
          <div className="flex flex-wrap gap-2 relative z-10">
            <span className="px-2.5 py-1 rounded bg-primary/10 text-primary text-xs font-mono font-bold uppercase tracking-wider">
              {job.department}
            </span>
            <span className="px-2.5 py-1 rounded bg-secondary/10 text-secondary text-xs font-mono font-bold uppercase tracking-wider">
              {job.jobType}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-heading text-heading leading-tight relative z-10">
            {job.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono text-muted-foreground pt-1 border-t border-border/60 relative z-10">
            <div className="flex items-center gap-1.5">
              <RiMapPin2Line className="text-primary text-sm shrink-0" />
              <span>{job.location}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <RiCoinsLine className="text-primary text-base shrink-0" />
              <span className="font-bold text-heading">{job.salaryRange}</span>
            </div>
            {job.createdAt && (
              <div className="flex items-center gap-1.5">
                <RiCalendarLine className="text-primary text-sm shrink-0" />
                <span>
                  {new Date(job.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Job Details Card */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-8 shadow-sm blueprint-corners relative">
          <div className="blueprint-corners-inner" />

          {/* Description */}
          <div className="space-y-3 relative z-10">
            <h2 className="text-sm font-mono font-bold text-heading uppercase tracking-widest flex items-center gap-2 border-b border-border/60 pb-2">
              <RiBriefcaseLine className="text-primary text-base" />
              {language === "en" ? "Job Description" : "কাজের বিবরণ"}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap font-sans">
              {job.description}
            </p>
          </div>

          {/* Requirements */}
          <div className="space-y-3 relative z-10">
            <h2 className="text-sm font-mono font-bold text-heading uppercase tracking-widest flex items-center gap-2 border-b border-border/60 pb-2">
              <RiCheckDoubleLine className="text-primary text-base" />
              {language === "en" ? "Job Requirements & Qualifications" : "কাজের যোগ্যতাসমূহ"}
            </h2>
            <div className="rounded-xl border border-border bg-muted/20 p-5 sm:p-6">
              <ul className="space-y-3">
                {job.requirements
                  .split("\n")
                  .filter((r) => r.trim().length > 0)
                  .map((req, i) => (
                    <li
                      key={i}
                      className="flex gap-2.5 items-start text-xs sm:text-sm text-muted-foreground leading-relaxed font-sans"
                    >
                      <RiCheckDoubleLine className="text-primary shrink-0 text-base mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
              </ul>
            </div>
          </div>

          {/* Apply CTA Block */}
          <div className="pt-6 border-t border-border/60 flex flex-col sm:flex-row gap-4 items-center justify-between relative z-10">
            <div className="flex items-center gap-2 text-xs font-sans text-muted-foreground">
              <RiShieldUserLine className="text-lg text-primary shrink-0" />
              <span>
                {language === "en"
                  ? "Your privacy is protected under our hiring policies."
                  : "নিয়োগ নীতিমালা অনুযায়ী তথ্যের নিরাপত্তা নিশ্চিত থাকবে।"}
              </span>
            </div>

            <a
              href={job.googleFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-primary text-primary-foreground font-heading font-bold text-xs uppercase tracking-wider hover:opacity-95 active:scale-[0.98] transition-all shadow-md cursor-pointer"
            >
              <span>{language === "en" ? "Apply Now" : "আবেদন করুন"}</span>
              <RiExternalLinkLine className="text-base" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
