"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { useQuery } from "@tanstack/react-query";
import { RiArrowRightLine, RiBuildingLine, RiSearchLine, RiMapPinLine, RiHammerLine, RiPaintBrushLine } from "react-icons/ri";
import { projectService } from "@/services/project.service";
import type { ProjectResponseDto } from "@/types";
import { useTranslation } from "@/hooks/useTranslation";
import dynamic from "next/dynamic";

const CompletedWorksMap = dynamic(() => import("@/components/completed-works-map"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-zinc-500/5 flex flex-col items-center justify-center text-sm text-muted-foreground gap-3 animate-pulse">
      <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
      Loading Map...
    </div>
  ),
});

function ProjectsContent() {
  const [search, setSearch] = useState("");
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category")?.toLowerCase() || "all";
  const { language } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => projectService.getAll(true),
  });

  const projects: ProjectResponseDto[] = data?.data ?? [];

  // Filter projects by Category and Search query
  const filtered = projects.filter((p) => {
    const projectCategory = (p.category ?? "").toLowerCase();
    const isInterior = projectCategory.includes("interior");

    let matchesCategory = false;
    if (categoryParam === "all") {
      // Default view on projects page shows all non-interior projects (Project Design & Project Construction)
      matchesCategory = !isInterior;
    } else if (categoryParam === "design" || categoryParam.includes("design")) {
      matchesCategory = !isInterior && projectCategory.includes("design");
    } else if (categoryParam === "construction" || categoryParam.includes("construction")) {
      matchesCategory = !isInterior && projectCategory.includes("construction");
    } else {
      matchesCategory = projectCategory === categoryParam || projectCategory.includes(categoryParam);
    }

    const matchesSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase()) ||
      (p.location ?? "").toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getStatusText = (status: string) => {
    const s = status?.toLowerCase();
    if (language === "en") {
      if (s === "completed") return "Completed";
      if (s === "ongoing" || s === "running") return "Ongoing";
      if (s === "upcoming") return "Upcoming";
      return "Completed";
    } else {
      if (s === "completed") return "সম্পন্ন";
      if (s === "ongoing" || s === "running") return "চলমান";
      if (s === "upcoming") return "আসন্ন";
      return "সম্পন্ন";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "completed":
        return "bg-green-500/10 text-green-600 border-green-500/20";
      case "ongoing":
      case "running":
        return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "upcoming":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      default:
        return "bg-green-500/10 text-green-600 border-green-500/20";
    }
  };

  return (
    <div className="min-h-screen pt-24 bg-background">
      <title>{language === "en" ? "Signature Infrastructure & Building Projects | Victory Design & Construction" : "সিভিল ইঞ্জিনিয়ারিং শোকেস | ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}</title>
      
      {/* Header section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-3xl space-y-3">
          <p className="text-primary text-xs font-mono font-bold uppercase tracking-wider">
            {language === "en" ? "Engineering Projects" : "ইঞ্জিনিয়ারিং প্রজেক্টস"}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-heading font-heading">
            {language === "en" ? "Structural & Civil Engineering Showcase" : "স্ট্রাকচারাল ও সিভিল ইঞ্জিনিয়ারিং শোকেস"}
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
            {language === "en"
              ? "Discover our legacy of heavy industrial infrastructure, steel structures, soil assessments, foundation calculations, and architectural landmarks."
              : "ভারী শিল্প অবকাঠামো, স্টিল স্ট্রাকচার, সয়েল টেস্ট, ফাউন্ডেশন ডিজাইন এবং স্থাপত্য ল্যান্ডমার্কের ক্ষেত্রে আমাদের কাজের বিবরণসমূহ দেখুন।"}
          </p>
        </div>

        {/* Search controls */}
        <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          <h2 className="text-base font-bold text-heading font-heading flex items-center gap-1.5">
            {categoryParam === "design" ? (
              <>
                <RiPaintBrushLine className="text-primary text-lg" />
                {language === "en" ? "Design Portfolio" : "স্ট্রাকচারাল ডিজাইনসমূহ"}
              </>
            ) : (
              <>
                <RiHammerLine className="text-primary text-lg" />
                {language === "en" ? "Construction Execution" : "বাস্তবায়িত প্রজেক্টসমূহ"}
              </>
            )}
          </h2>
          {/* Search bar */}
          <div className="relative w-full sm:max-w-xs">
            <RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/80 text-sm" />
            <input
              type="text"
              placeholder={language === "en" ? "Search projects..." : "প্রজেক্ট খুঁজুন..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
            />
          </div>
        </div>
      </div>

      {/* Projects list */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded border border-border overflow-hidden bg-card animate-pulse">
                <div className="h-52 bg-muted" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-muted rounded w-2/3" />
                  <div className="h-3 bg-muted rounded w-full" />
                  <div className="h-3 bg-muted rounded w-5/6" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center bg-card rounded-md border border-border/80 max-w-lg mx-auto px-6 blueprint-corners">
            <div className="blueprint-corners-inner" />
            <RiBuildingLine className="text-5xl text-muted-foreground/30 mb-4 text-primary animate-pulse" />
            <h3 className="text-base font-semibold text-heading mb-2">
              {language === "en" ? "No projects found" : "কোনো প্রজেক্ট পাওয়া যায়নি"}
            </h3>
            <p className="text-muted-foreground text-xs max-w-xs leading-relaxed">
              {language === "en" 
                ? "Try adjusting your search filters or query parameters." 
                : "অনুগ্রহ করে আপনার অনুসন্ধানের শব্দটি পরিবর্তন করে আবার চেষ্টা করুন।"}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <p className="text-xs text-muted-foreground font-mono">
                {language === "en" ? (
                  <>
                    Showing <span className="font-semibold text-foreground">{filtered.length}</span> project{filtered.length !== 1 ? "s" : ""}
                  </>
                ) : (
                  <>
                    মোট <span className="font-semibold text-foreground">{filtered.length}</span>টি প্রজেক্ট প্রদর্শিত হচ্ছে
                  </>
                )}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="technical-card group rounded-md border border-border bg-card overflow-hidden hover:border-primary/45 transition-all duration-300 flex flex-col blueprint-corners"
                >
                  <div className="blueprint-corners-inner" />
                  {/* Project Image */}
                  <div className="h-52 bg-muted relative overflow-hidden shrink-0">
                    {project.imageUrl ? (
                      <img 
                        src={project.imageUrl} 
                        alt={project.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                        <RiBuildingLine className="text-4xl text-primary/30" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors duration-200" />
                    
                    {/* Status Badge */}
                    <div className="absolute top-3 right-3 z-10">
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold uppercase tracking-wider shadow-sm bg-card ${getStatusColor(project.status)}`}>
                        {getStatusText(project.status)}
                      </span>
                    </div>
                  </div>

                  {/* Project Info */}
                  <div className="p-5 flex flex-col flex-1 justify-between space-y-4">
                    <div className="space-y-2">
                      <span className="text-[10px] font-mono font-bold text-primary uppercase tracking-wider">
                        {project.category || (language === "en" ? "Engineering Project" : "ইঞ্জিনিয়ারিং প্রজেক্ট")}
                      </span>
                      <h3 className="font-heading font-bold text-sm text-heading leading-snug group-hover:text-primary transition-colors line-clamp-2">
                        {project.title}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed font-sans">
                        {project.description}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-border/60">
                      {project.location && (
                        <div className="flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground">
                          <RiMapPinLine className="text-primary text-xs shrink-0" />
                          <span>{project.location}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        {project.clientName ? (
                          <div className="text-[10px] font-sans text-muted-foreground">
                            <span>{language === "en" ? "Client: " : "ক্লায়েন্ট: "}</span>
                            <span className="font-semibold text-foreground line-clamp-1 max-w-[120px] inline-block align-bottom">{project.clientName}</span>
                          </div>
                        ) : (
                          <div />
                        )}
                        <span className="inline-flex items-center gap-1 text-[10px] text-primary font-heading font-bold uppercase tracking-wider group-hover:translate-x-0.5 transition-transform">
                          {language === "en" ? "View Details" : "বিস্তারিত দেখুন"} <RiArrowRightLine />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ── Completed Works Map Section ─────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-border mt-16 space-y-8">
        <div className="max-w-3xl space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-heading font-bold uppercase tracking-wider">
            {language === "en" ? "Service Area" : "কার্যক্ষেত্র"}
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-heading font-heading">
            {language === "en" ? "Completed Work Locations in Bangladesh" : "বাংলাদেশে সমাপ্ত কাজের স্থানসমূহ"}
          </h2>
          <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed font-sans">
            {language === "en"
              ? "We have successfully executed engineering consultancy, structural detailing, and design projects across major hubs in Bangladesh."
              : "আমরা সফলভাবে বাংলাদেশের বিভিন্ন গুরুত্বপূর্ণ এলাকায় সিভিল, আর্কিটেকচারাল এবং ইন্টেরিয়র ডিজাইন বাস্তবায়ন করেছি।"}
          </p>
        </div>

        <div className="rounded-3xl border border-border overflow-hidden h-[500px] shadow-sm hover:border-primary/20 transition-all duration-300">
          <CompletedWorksMap />
        </div>
      </section>
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen pt-24 flex items-center justify-center bg-background text-muted-foreground text-sm font-semibold">Loading...</div>}>
      <ProjectsContent />
    </Suspense>
  );
}
