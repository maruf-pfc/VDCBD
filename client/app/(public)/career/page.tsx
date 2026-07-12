"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { jobService } from "@/services/job.service";
import type { JobResponseDto } from "@/types";
import {
  RiBriefcaseLine,
  RiMapPin2Line,
  RiCoinsLine,
  RiSearchLine,
  RiCloseLine,
  RiArrowRightUpLine,
  RiCheckDoubleLine,
  RiShieldUserLine,
} from "react-icons/ri";
import { useTranslation } from "@/hooks/useTranslation";

export default function CareerPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDept, setSelectedDept] = useState("All");
  const [selectedType, setSelectedType] = useState("All");
  const [activeJob, setActiveJob] = useState<JobResponseDto | null>(null);
  const { language } = useTranslation();

  const { data: apiResponse, isLoading, error } = useQuery({
    queryKey: ["publicJobs"],
    queryFn: () => jobService.getAll(true),
  });

  const jobs: JobResponseDto[] = apiResponse?.data || [];

  // Filter logic
  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = selectedDept === "All" || job.department === selectedDept;
    const matchesType = selectedType === "All" || job.jobType === selectedType;
    return matchesSearch && matchesDept && matchesType;
  });

  // Extract unique departments and types for filters
  const departments = ["All", ...Array.from(new Set(jobs.map((j) => j.department)))];
  const jobTypes = ["All", ...Array.from(new Set(jobs.map((j) => j.jobType)))];

  return (
    <div className="space-y-16 py-16 min-h-screen bg-[#FAFAFA] text-foreground">
      <title>{language === "en" ? "Careers & Opportunities | Victory Design & Construction Ltd" : "ক্যারিয়ার সুযোগ | ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন লিমিটেড"}</title>
      
      {/* Hero section */}
      <section
        className="relative pt-24 pb-8 overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% -10%, hsl(var(--primary) / 0.12), transparent)",
        }}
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

      {/* Search & Filter Controls */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded border border-border bg-card p-6 sm:p-8 shadow-sm space-y-6 blueprint-corners">
          <div className="blueprint-corners-inner" />
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 relative z-10">
            
            {/* Search Input */}
            <div className="md:col-span-6 relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-muted-foreground pointer-events-none">
                <RiSearchLine className="text-base" />
              </span>
              <input
                type="text"
                placeholder={language === "en" ? "Search open roles..." : "কাঙ্ক্ষিত পদ অনুসন্ধান করুন..."}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground placeholder:text-muted-foreground transition-all"
              />
            </div>

            {/* Department Filter */}
            <div className="md:col-span-3">
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full px-3.5 py-3 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground transition-all"
              >
                <option value="All">{language === "en" ? "All Departments" : "সকল বিভাগ"}</option>
                {departments.filter(d => d !== "All").map((dept, i) => (
                  <option key={i} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            {/* JobType Filter */}
            <div className="md:col-span-3">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-3.5 py-3 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground transition-all"
              >
                <option value="All">{language === "en" ? "All Job Types" : "কাজের ধরণ"}</option>
                {jobTypes.filter(t => t !== "All").map((type, i) => (
                  <option key={i} value={type}>{type}</option>
                ))}
              </select>
            </div>

          </div>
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
        ) : filteredJobs.length === 0 ? (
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
            {filteredJobs.map((job) => (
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
                      {job.title}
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

                  <button
                    onClick={() => setActiveJob(job)}
                    className="inline-flex items-center gap-0.5 text-xs font-heading font-bold text-primary hover:text-secondary transition-colors cursor-pointer"
                  >
                    <span>{language === "en" ? "View Details" : "বিস্তারিত দেখুন"}</span>
                    <RiArrowRightUpLine className="text-base" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Details modal dialog */}
      {activeJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10">
          {/* Backdrop */}
          <div
            onClick={() => setActiveJob(null)}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />

          {/* Dialog Card */}
          <div className="relative bg-card rounded border border-border w-full max-w-2xl overflow-hidden shadow-xl flex flex-col max-h-[85vh] z-10 blueprint-corners">
            <div className="blueprint-corners-inner" />
            
            {/* Header */}
            <div className="p-6 border-b border-border/60 bg-[#FAFAFA] relative">
              <button
                onClick={() => setActiveJob(null)}
                className="absolute top-4 right-4 p-1.5 rounded border border-border hover:border-primary/20 text-muted-foreground hover:text-primary transition-all shadow-sm cursor-pointer"
              >
                <RiCloseLine className="text-lg" />
              </button>

              <div className="space-y-3 pr-10">
                <div className="flex flex-wrap gap-2">
                  <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-mono font-bold uppercase tracking-wider">
                    {activeJob.department}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-secondary/10 text-secondary text-[10px] font-mono font-bold uppercase tracking-wider">
                    {activeJob.jobType}
                  </span>
                </div>
                <h2 className="text-lg font-bold font-heading text-heading leading-tight">
                  {activeJob.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] font-mono text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <RiMapPin2Line /> <span>{activeJob.location}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <RiCoinsLine className="text-base text-primary" /> <span>{activeJob.salaryRange}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Content Body (Scrollable) */}
            <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-grow">
              
              {/* Description */}
              <div className="space-y-2">
                <h4 className="text-xs font-mono font-bold text-heading uppercase tracking-widest flex items-center gap-1.5 border-b border-border/60 pb-1">
                  {language === "en" ? "Job Description" : "কাজের বিবরণ"}
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap font-sans">
                  {activeJob.description}
                </p>
              </div>

              {/* Requirements */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-mono font-bold text-heading uppercase tracking-widest flex items-center gap-1.5 border-b border-border/60 pb-1">
                  {language === "en" ? "Job Requirements" : "কাজের যোগ্যতাসমূহ"}
                </h4>
                <div className="rounded border border-border bg-muted/20 p-5 blueprint-corners">
                  <div className="blueprint-corners-inner" />
                  <ul className="space-y-2.5 relative z-10">
                    {activeJob.requirements.split("\n").filter((r) => r.trim().length > 0).map((req, i) => (
                      <li key={i} className="flex gap-2 items-start text-xs text-muted-foreground leading-relaxed font-sans">
                        <RiCheckDoubleLine className="text-primary shrink-0 text-base mt-0.5" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

            </div>

            {/* Footer Apply CTA */}
            <div className="p-6 border-t border-border/60 bg-[#FAFAFA] flex flex-wrap gap-4 items-center justify-between shrink-0">
              <div className="flex items-center gap-1.5 text-[10px] font-sans text-muted-foreground">
                <RiShieldUserLine className="text-base text-primary" />
                <span>{language === "en" ? "Your privacy is protected under our hiring policies." : "নিয়োগ নীতিমালা অনুযায়ী তথ্যের নিরাপত্তা নিশ্চিত থাকবে।"}</span>
              </div>

              <a
                href={activeJob.googleFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-2.5 rounded bg-primary text-primary-foreground font-heading font-bold text-xs uppercase tracking-wider hover:opacity-90 transition-all shadow-sm cursor-pointer"
              >
                <span>{language === "en" ? "Apply Now" : "আবেদন করুন"}</span>
              </a>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
