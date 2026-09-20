"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { jobService } from "@/services/job.service";
import type { JobResponseDto } from "@/types";
import {
  RiBriefcaseLine,
  RiMapPin2Line,
  RiCoinsLine,
  RiArrowRightUpLine,
} from "react-icons/ri";
import { useTranslation } from "@/hooks/useTranslation";

export default function CareerPage() {
  const { language } = useTranslation();

  const { data: apiResponse, isLoading, error } = useQuery({
    queryKey: ["publicJobs"],
    queryFn: () => jobService.getAll(true),
  });

  const jobs: JobResponseDto[] = apiResponse?.data || [];

  return (
    <div className="space-y-16 py-16 min-h-screen bg-background text-foreground">
      <title>{language === "en" ? "Careers & Opportunities | Victory Design & Construction" : "ক্যারিয়ার সুযোগ | ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}</title>
      
      {/* Hero section */}
      <section
        className="relative pt-24 pb-8 overflow-hidden bg-primary/5"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <span className="inline-block px-4 py-1.5 rounded border border-primary/20 bg-primary/5 text-primary text-xs font-mono font-bold uppercase tracking-wider">
            {language === "en" ? "We Are Hiring" : "আমরা নতুন কর্মী খুঁজছি"}
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-heading font-heading">
            {language === "en" ? "Join Our Team &" : "আমাদের দলে যোগ দিন এবং"}{" "}
            <span className="text-primary font-bold">
              {language === "en" ? "Build the Future" : "ভবিষ্যত গড়ে তুলুন"}
            </span>
          </h1>
          <p className="max-w-2xl mx-auto text-xs sm:text-sm text-muted-foreground leading-relaxed font-sans">
            {language === "en"
              ? "Explore open opportunities in architecture, structural engineering, site management, and interior planning. Be part of Bangladesh’s rising construction consultant firm."
              : "আর্কিটেকচার, স্ট্রাকচারাল ইঞ্জিনিয়ারিং, সাইট ম্যানেজমেন্ট এবং ইন্টেরিয়র ডিজাইনে আপনার ক্যারিয়ার গড়ুন। বাংলাদেশের একটি বিকাশমান কনস্ট্রাকশন কনসালটেন্সি ফার্মে যুক্ত হন।"}
          </p>
        </div>
      </section>

      {/* Careers Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="rounded border border-border p-6 bg-card space-y-4 animate-pulse">
                <div className="h-5 w-2/3 bg-muted rounded" />
                <div className="h-4 w-1/3 bg-muted rounded" />
                <div className="space-y-2 py-4">
                  <div className="h-3 w-full bg-muted rounded" />
                  <div className="h-3 w-5/6 bg-muted rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded border border-red-500/20 bg-red-500/5 p-8 text-center max-w-xl mx-auto space-y-4 blueprint-corners">
            <div className="blueprint-corners-inner" />
            <h3 className="font-heading font-bold text-sm text-red-500">
              {language === "en" ? "Failed to fetch careers" : "নিয়োগ বিজ্ঞপ্তি লোড করা যায়নি"}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {language === "en"
                ? "There was an unexpected error retrieving active jobs listings. Please refresh the page or try again later."
                : "সক্রিয় নিয়োগ বিজ্ঞপ্তি পুনরুদ্ধারে একটি অপ্রত্যাশিত ত্রুটি ঘটেছে। অনুগ্রহ করে পৃষ্ঠাটি রিফ্রেশ করুন।"}
            </p>
          </div>
        ) : jobs.length === 0 ? (
          <div className="rounded border border-border bg-card p-12 text-center max-w-xl mx-auto space-y-4 blueprint-corners">
            <div className="blueprint-corners-inner" />
            <RiBriefcaseLine className="text-4xl text-primary/60 mx-auto animate-pulse" />
            <h3 className="font-heading font-bold text-sm text-heading">
              {language === "en" ? "No open positions found" : "কোনো বিজ্ঞপ্তি খুঁজে পাওয়া যায়নি"}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {language === "en"
                ? "We couldn't find any roles matching your current search parameters. Browse our other categories or check back later!"
                : "আপনার অনুসন্ধানের সাথে মিলে যায় এমন কোনো পদ খুঁজে পাওয়া যায়নি। অনুগ্রহ করে পরবর্তীতে আবার চেষ্টা করুন।"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="technical-card rounded border border-border bg-card p-6 flex flex-col justify-between hover:border-primary/40 hover:shadow-md transition-all group duration-300 relative overflow-hidden blueprint-corners"
              >
                <div className="blueprint-corners-inner" />
                
                <div className="space-y-4 relative z-10">
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-mono font-bold uppercase tracking-wider">
                      {job.department}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-secondary/10 text-secondary text-[10px] font-mono font-bold uppercase tracking-wider">
                      {job.jobType}
                    </span>
                  </div>
                  
                  <div>
                    <h3 className="font-heading font-bold text-sm text-heading group-hover:text-primary transition-colors duration-200 line-clamp-1">
                      <Link href={`/career/${job.id}`}>
                        {job.title}
                      </Link>
                    </h3>
                    <div className="flex items-center gap-1 text-[10px] font-mono text-muted-foreground mt-1">
                      <RiMapPin2Line /> <span>{job.location}</span>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 font-sans">
                    {job.description}
                  </p>
                </div>

                <div className="pt-6 border-t border-border/60 mt-6 flex items-center justify-between relative z-10">
                  <div className="flex items-center gap-1 text-[10px] font-mono font-bold text-heading">
                    <RiCoinsLine className="text-sm text-primary" />
                    <span>{job.salaryRange}</span>
                  </div>

                  <Link
                    href={`/career/${job.id}`}
                    className="inline-flex items-center gap-0.5 text-xs font-heading font-bold text-primary hover:text-secondary transition-colors cursor-pointer"
                  >
                    <span>{language === "en" ? "View Details" : "বিস্তারিত দেখুন"}</span>
                    <RiArrowRightUpLine className="text-base" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
