"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  RiArrowRightLine,
  RiSearchLine,
  RiCodeSSlashLine,
  RiGlobalLine,
  RiShoppingCartLine,
  RiLayoutMasonryLine,
  RiExternalLinkLine,
  RiComputerLine,
} from "react-icons/ri";
import { projectService } from "@/services/project.service";
import type { ProjectResponseDto } from "@/types";
import { useTranslation } from "@/hooks/useTranslation";

const CATEGORY_FILTERS = [
  { id: "all", labelEn: "All Projects", labelBn: "সব প্রজেক্ট" },
  { id: "fullstack", labelEn: "Full-Stack Apps", labelBn: "ফুল-স্ট্যাক অ্যাপ" },
  { id: "corporate", labelEn: "Corporate Websites", labelBn: "কর্পোরেট সাইট" },
  { id: "ecommerce", labelEn: "E-Commerce & Systems", labelBn: "ই-কমার্স" },
];

function getStatusColor(status: string) {
  switch (status?.toLowerCase()) {
    case "completed": return "bg-green-500/10 text-green-600 border-green-500/20";
    case "ongoing": case "running": return "bg-amber-500/10 text-amber-600 border-amber-500/20";
    case "upcoming": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
    default: return "bg-green-500/10 text-green-600 border-green-500/20";
  }
}

function getStatusText(status: string, lang: string) {
  const s = status?.toLowerCase();
  if (lang === "en") {
    if (s === "completed") return "Completed";
    if (s === "ongoing" || s === "running") return "Live / Ongoing";
    if (s === "upcoming") return "Upcoming";
    return "Completed";
  }
  if (s === "completed") return "সম্পন্ন";
  if (s === "ongoing" || s === "running") return "চলমান";
  if (s === "upcoming") return "আসন্ন";
  return "সম্পন্ন";
}

function WebDevContent() {
  const [search, setSearch] = useState("");
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category")?.toLowerCase() || "all";
  const { language } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => projectService.getAll(true),
  });

  const projects: ProjectResponseDto[] = data?.data ?? [];

  // Only show web/software projects
  const filtered = projects.filter((p) => {
    const cat = (p.category ?? "").toLowerCase();
    const isWeb = cat.includes("web") || cat.includes("software") || cat.includes("development");
    if (!isWeb) return false;

    // Sub-category filter from URL param
    if (categoryParam !== "all") {
      if (categoryParam === "fullstack" && !cat.includes("full")) return false;
      if (categoryParam === "corporate" && !cat.includes("corporate") && !cat.includes("cms") && !cat.includes("wordpress")) return false;
      if (categoryParam === "ecommerce" && !cat.includes("ecommerce") && !cat.includes("shop") && !cat.includes("system")) return false;
    }

    const matchesSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      (p.description ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (p.clientName ?? "").toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="min-h-screen pt-24 bg-background">
      <title>
        {language === "en"
          ? "Web Design & Software Development Projects | VDCBD"
          : "ওয়েব ডিজাইন ও সফটওয়্যার ডেভেলপমেন্ট | ভিডিসিবিডি"}
      </title>

      {/* Hero Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-3xl space-y-3">
          <p className="section-label">
            {language === "en" ? "SWE Department" : "সফটওয়্যার ইঞ্জিনিয়ারিং"}
          </p>
          <h1 className="section-heading">
            {language === "en"
              ? "Web Design & Software Development"
              : "ওয়েব ডিজাইন ও সফটওয়্যার ডেভেলপমেন্ট"}
          </h1>
          <p className="section-subheading">
            {language === "en"
              ? "Custom full-stack web applications, corporate websites, enterprise systems, and e-commerce platforms built by our in-house SWE department."
              : "আমাদের সফটওয়্যার ইঞ্জিনিয়ারিং বিভাগের তৈরি কাস্টম ওয়েব অ্যাপ, কর্পোরেট সাইট, এন্টারপ্রাইজ সিস্টেম এবং ই-কমার্স প্ল্যাটফর্ম।"}
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-8 flex flex-wrap gap-2">
          {CATEGORY_FILTERS.map((cat) => (
            <Link
              key={cat.id}
              href={cat.id === "all" ? "/web-development" : `/web-development?category=${cat.id}`}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                categoryParam === cat.id || (cat.id === "all" && categoryParam === "all")
                  ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25 font-bold"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
              }`}
            >
              {language === "bn" ? cat.labelBn : cat.labelEn}
            </Link>
          ))}
        </div>

        {/* Search */}
        <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          <h2 className="text-base sm:text-lg font-bold text-heading font-heading flex items-center gap-2">
            <RiCodeSSlashLine className="text-primary text-xl" />
            {language === "en" ? "Client Projects" : "ক্লায়েন্ট প্রজেক্টসমূহ"}
          </h2>
          <div className="relative w-full sm:max-w-xs">
            <RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/80 text-sm" />
            <input
              type="text"
              placeholder={language === "en" ? "Search projects..." : "প্রজেক্ট খুঁজুন..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
            />
          </div>
        </div>
      </div>

      {/* Projects Grid */}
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
            <RiComputerLine className="text-5xl text-muted-foreground/30 mb-4 text-primary" />
            <h3 className="text-lg font-heading font-bold text-heading mb-2">
              {language === "en" ? "No web projects yet" : "কোনো ওয়েব প্রজেক্ট পাওয়া যায়নি"}
            </h3>
            <p className="text-muted-foreground text-sm max-w-xs leading-relaxed">
              {language === "en"
                ? "Web & software projects will appear here once published by the admin."
                : "অ্যাডমিন প্রকাশ করলে ওয়েব প্রজেক্টগুলো এখানে দেখা যাবে।"}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <p className="text-xs sm:text-sm text-muted-foreground font-mono">
                {language === "en" ? (
                  <>Showing <span className="font-semibold text-foreground">{filtered.length}</span> project{filtered.length !== 1 ? "s" : ""}</>
                ) : (
                  <>মোট <span className="font-semibold text-foreground">{filtered.length}</span>টি প্রজেক্ট</>
                )}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((project) => (
                <div
                  key={project.id}
                  className="technical-card group rounded-xl border border-border bg-card overflow-hidden hover:border-primary/45 transition-all duration-300 flex flex-col blueprint-corners"
                >
                  <div className="blueprint-corners-inner" />

                  {/* Project Image / Preview */}
                  <div className="h-52 bg-muted relative overflow-hidden shrink-0">
                    {project.imageUrl ? (
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                        <RiLayoutMasonryLine className="text-5xl text-primary/30" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors duration-200" />

                    {/* Status badge */}
                    <div className="absolute top-3 right-3 z-10">
                      <span className={`px-2.5 py-1 rounded border text-xs font-mono font-bold uppercase tracking-wider shadow-sm bg-card/95 backdrop-blur-xs ${getStatusColor(project.status)}`}>
                        {getStatusText(project.status, language)}
                      </span>
                    </div>

                    {/* Live link badge if videoUrl holds a live URL */}
                    {project.videoUrl && (
                      <a
                        href={project.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="absolute top-3 left-3 z-10 flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold shadow-md hover:bg-primary/90 transition-colors"
                      >
                        <RiExternalLinkLine className="text-xs" />
                        {language === "en" ? "Live Preview" : "লাইভ দেখুন"}
                      </a>
                    )}
                  </div>

                  {/* Card body */}
                  <div className="p-5 flex flex-col flex-1 justify-between space-y-4">
                    <div className="space-y-2">
                      <span className="text-xs font-mono font-bold text-primary uppercase tracking-wider flex items-center gap-1">
                        <RiGlobalLine className="text-xs" />
                        {project.category || "Web & Software"}
                      </span>
                      <h3 className="font-heading font-bold text-base sm:text-lg text-heading leading-snug group-hover:text-primary transition-colors line-clamp-2">
                        {project.title}
                      </h3>
                      <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed font-sans">
                        {project.description}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-border/60">
                      {project.clientName && (
                        <div className="text-xs font-sans text-muted-foreground">
                          <span>{language === "en" ? "Client: " : "ক্লায়েন্ট: "}</span>
                          <span className="font-semibold text-foreground">{project.clientName}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/projects/${project.id}`}
                          className="inline-flex items-center gap-1 text-xs text-muted-foreground font-heading font-semibold hover:text-foreground transition-colors"
                        >
                          {language === "en" ? "Case Study" : "বিস্তারিত"} <RiArrowRightLine />
                        </Link>

                        {project.videoUrl && (
                          <a
                            href={project.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-primary font-heading font-bold hover:underline transition-colors"
                          >
                            <RiExternalLinkLine className="text-xs" />
                            {language === "en" ? "Live Preview" : "লাইভ দেখুন"}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Capabilities strip */}
      <section className="border-t border-border bg-card/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="max-w-3xl mx-auto text-center space-y-3 mb-10">
            <p className="section-label">
              {language === "en" ? "Our Expertise" : "আমাদের দক্ষতা"}
            </p>
            <h2 className="section-heading">
              {language === "en" ? "What We Build" : "আমরা কী তৈরি করি"}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: RiCodeSSlashLine,
                title: language === "en" ? "Full-Stack Apps" : "ফুল-স্ট্যাক অ্যাপ",
                desc: language === "en" ? "MERN / ASP.NET Core, REST API, real-time dashboards." : "MERN / ASP.NET Core, REST API, রিয়েল-টাইম ড্যাশবোর্ড।",
              },
              {
                icon: RiGlobalLine,
                title: language === "en" ? "Corporate Websites" : "কর্পোরেট ওয়েবসাইট",
                desc: language === "en" ? "Next.js & WordPress — fast, SEO-optimised, CMS-managed." : "Next.js ও WordPress — দ্রুত, SEO-অপটিমাইজড, CMS চালিত।",
              },
              {
                icon: RiShoppingCartLine,
                title: language === "en" ? "E-Commerce & ERP" : "ই-কমার্স ও ইআরপি",
                desc: language === "en" ? "Custom shop & checkout flows, inventory and order management." : "কাস্টম শপ, চেকআউট ফ্লো, ইনভেন্টরি ও অর্ডার ম্যানেজমেন্ট।",
              },
              {
                icon: RiLayoutMasonryLine,
                title: language === "en" ? "UI/UX Design" : "ইউআই/ইউএক্স ডিজাইন",
                desc: language === "en" ? "Figma prototypes, design systems, accessible responsive interfaces." : "ফিগমা প্রোটোটাইপ, ডিজাইন সিস্টেম, অ্যাক্সেসিবল রেসপন্সিভ UI।",
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="technical-card flex flex-col gap-3 p-5 rounded-xl border border-border bg-card hover:border-primary/40 transition-all"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Icon className="text-primary text-xl" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm text-heading mb-1">{title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function WebDevelopmentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen pt-24 flex items-center justify-center bg-background text-muted-foreground text-sm font-semibold">Loading...</div>}>
      <WebDevContent />
    </Suspense>
  );
}
