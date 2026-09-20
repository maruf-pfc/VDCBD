"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  RiCodeSSlashLine,
  RiGlobalLine,
  RiRobotLine,
  RiExternalLinkLine,
  RiComputerLine,
  RiArrowRightLine,
  RiSearchLine,
  RiLayoutMasonryLine,
  RiCheckLine,
} from "react-icons/ri";
import { useTranslation } from "@/hooks/useTranslation";

// ── Service category filters ────────────────────────────────────────────────
const FILTERS = [
  { id: "all", labelEn: "All Projects", labelBn: "সব প্রজেক্ট", icon: RiGlobalLine },
  { id: "custom", labelEn: "Custom Web Service", labelBn: "কাস্টম ওয়েব", icon: RiCodeSSlashLine },
  { id: "cms", labelEn: "CMS Web Service", labelBn: "সিএমএস ওয়েব", icon: RiLayoutMasonryLine },
  { id: "automation", labelEn: "Automation Service", labelBn: "অটোমেশন", icon: RiRobotLine },
];

// ── Dummy / seed projects (replaced by live API data once admin publishes them) ─
const DUMMY_PROJECTS = [
  {
    id: "demo-vdcbd",
    category: "custom",
    title: "VDCBD – Corporate Platform & Training LMS",
    client: "Victory Design & Construction BD",
    summary:
      "Full-stack Next.js + ASP.NET Core platform with training enrollment, admin dashboard, project showcase, multi-role auth, Cloudinary media, and SSE-powered AI chatbot.",
    tags: ["Next.js 15", "ASP.NET Core 9", "PostgreSQL", "Cloudinary", "TailwindCSS"],
    liveUrl: "https://vdcbd.com",
    imageUrl:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80",
    status: "Live",
  },
  {
    id: "demo-arch-firm",
    category: "cms",
    title: "ArchSpace – WordPress Architecture Studio Site",
    client: "ArchSpace Consultancy",
    summary:
      "Pixel-perfect WordPress site with Elementor Pro, custom ACF project gallery, multilingual support, and sub-2s LCP score.",
    tags: ["WordPress", "Elementor Pro", "ACF", "WPML", "WooCommerce"],
    liveUrl: "https://archspace.com.bd",
    imageUrl:
      "https://images.unsplash.com/photo-1486325212027-8081e485255e?w=800&auto=format&fit=crop&q=80",
    status: "Live",
  },
  {
    id: "demo-crm-auto",
    category: "automation",
    title: "LeadFlow – n8n CRM & WhatsApp Automation Pipeline",
    client: "Real Estate Firm (NDA)",
    summary:
      "Self-hosted n8n workflow: lead capture → CRM entry → automated WhatsApp & email follow-up → Airtable reporting. Reduced manual data entry by 90%.",
    tags: ["n8n", "WhatsApp API", "Airtable", "Make.com", "OpenAI"],
    liveUrl: "",
    imageUrl:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80",
    status: "Completed",
  },
  {
    id: "demo-ecom",
    category: "custom",
    title: "ShopDhaka – Multi-Vendor E-Commerce Platform",
    client: "ShopDhaka Ltd.",
    summary:
      "MERN stack multi-vendor marketplace with Stripe & bKash payment gateway, vendor onboarding, real-time order tracking, and admin analytics.",
    tags: ["React", "Node.js", "MongoDB", "Stripe", "bKash API"],
    liveUrl: "",
    imageUrl:
      "https://images.unsplash.com/photo-1556742044-3c52d6e88c62?w=800&auto=format&fit=crop&q=80",
    status: "Completed",
  },
  {
    id: "demo-school",
    category: "cms",
    title: "BrightPath Academy – School Management Portal",
    client: "BrightPath International School",
    summary:
      "WordPress + Tutor LMS portal for 1,200+ students: online admissions, result publication, noticeboard, attendance tracker, and parent portal.",
    tags: ["WordPress", "Tutor LMS", "BuddyPress", "WooCommerce", "SEO"],
    liveUrl: "https://brightpathacademy.edu.bd",
    imageUrl:
      "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=800&auto=format&fit=crop&q=80",
    status: "Live",
  },
  {
    id: "demo-tele-auto",
    category: "automation",
    title: "TenderAlert – Automated Government Tender Monitor",
    client: "Construction Consortium (NDA)",
    summary:
      "Python + n8n scraper that monitors e-GP portal, parses tender notices, and pushes daily Telegram + email digests filtered by category and budget.",
    tags: ["Python", "n8n", "Telegram Bot API", "PostgreSQL", "Puppeteer"],
    liveUrl: "",
    imageUrl:
      "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop&q=80",
    status: "Live",
  },
];

function getStatusColor(status: string) {
  if (status === "Live") return "bg-green-500/10 text-green-600 border-green-500/20";
  return "bg-blue-500/10 text-blue-600 border-blue-500/20";
}

function WebDevContent() {
  const [search, setSearch] = useState("");
  const searchParams = useSearchParams();
  const catParam = searchParams.get("category") || "all";
  const { language } = useTranslation();

  const filtered = DUMMY_PROJECTS.filter((p) => {
    const matchesCat = catParam === "all" || p.category === catParam;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q) ||
      p.client.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  return (
    <div className="min-h-screen pt-24 bg-background">
      <title>
        {language === "en"
          ? "Web Design & Software Development | VDCBD"
          : "ওয়েব ডিজাইন ও সফটওয়্যার ডেভেলপমেন্ট | ভিডিসিবিডি"}
      </title>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <div className="max-w-3xl space-y-3">
          <p className="section-label">
            {language === "en" ? "SWE Department" : "সফটওয়্যার ইঞ্জিনিয়ারিং বিভাগ"}
          </p>
          <h1 className="section-heading">
            {language === "en"
              ? "Web Design & Software Development"
              : "ওয়েব ডিজাইন ও সফটওয়্যার ডেভেলপমেন্ট"}
          </h1>
          <p className="section-subheading">
            {language === "en"
              ? "Custom full-stack applications, CMS websites, and intelligent automation pipelines — built and delivered by our in-house SWE department."
              : "কাস্টম ফুল-স্ট্যাক অ্যাপ, সিএমএস ওয়েবসাইট এবং অটোমেশন পাইপলাইন — আমাদের ইন-হাউস সফটওয়্যার বিভাগের হাতে তৈরি।"}
          </p>
        </div>

        {/* ── Filter tabs ────────────────────────────────────────────── */}
        <div className="mt-8 flex flex-wrap gap-2">
          {FILTERS.map(({ id, labelEn, labelBn, icon: Icon }) => {
            const active = catParam === id;
            return (
              <Link
                key={id}
                href={id === "all" ? "/web-development" : `/web-development?category=${id}`}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                    : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
                }`}
              >
                <Icon className="text-sm shrink-0" />
                {language === "bn" ? labelBn : labelEn}
              </Link>
            );
          })}
        </div>

        {/* ── Search + result count ──────────────────────────────────── */}
        <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          <p className="text-xs sm:text-sm text-muted-foreground font-mono">
            {language === "en" ? (
              <>Showing <span className="font-semibold text-foreground">{filtered.length}</span> project{filtered.length !== 1 ? "s" : ""}</>
            ) : (
              <>মোট <span className="font-semibold text-foreground">{filtered.length}</span>টি প্রজেক্ট</>
            )}
          </p>
          <div className="relative w-full sm:max-w-xs">
            <RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70 text-sm" />
            <input
              type="text"
              placeholder={language === "en" ? "Search projects…" : "প্রজেক্ট খুঁজুন…"}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
            />
          </div>
        </div>
      </div>

      {/* ── Project grid ──────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center bg-card rounded-xl border border-border/80 max-w-md mx-auto px-6">
            <RiComputerLine className="text-5xl text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-heading font-bold text-heading mb-2">
              {language === "en" ? "No projects match" : "কোনো প্রজেক্ট পাওয়া যায়নি"}
            </h3>
            <p className="text-sm text-muted-foreground">
              {language === "en" ? "Try a different filter or search term." : "অন্য ফিল্টার বা শব্দ ব্যবহার করুন।"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((project) => {
              const catFilter = FILTERS.find((f) => f.id === project.category);
              const CatIcon = catFilter?.icon ?? RiGlobalLine;
              return (
                <div
                  key={project.id}
                  className="technical-card group flex flex-col rounded-xl border border-border bg-card overflow-hidden hover:border-primary/45 transition-all duration-300 blueprint-corners"
                >
                  <div className="blueprint-corners-inner" />

                  {/* Image */}
                  <div className="h-48 bg-muted relative overflow-hidden shrink-0">
                    {project.imageUrl ? (
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                        <RiLayoutMasonryLine className="text-5xl text-primary/20" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors duration-300" />

                    {/* Status pill */}
                    <div className="absolute top-3 right-3">
                      <span className={`px-2.5 py-1 rounded border text-[10px] font-mono font-bold uppercase tracking-wider bg-card/95 backdrop-blur-xs ${getStatusColor(project.status)}`}>
                        {project.status}
                      </span>
                    </div>

                    {/* Live badge */}
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="absolute top-3 left-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold shadow-md hover:bg-primary/90 transition-colors"
                      >
                        <RiExternalLinkLine className="text-xs" />
                        Live Preview
                      </a>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-5 flex flex-col flex-1 gap-3">
                    {/* Category label */}
                    <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-primary uppercase tracking-wider">
                      <CatIcon className="text-xs shrink-0" />
                      {catFilter ? (language === "bn" ? catFilter.labelBn : catFilter.labelEn) : project.category}
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="font-heading font-bold text-base text-heading leading-snug group-hover:text-primary transition-colors line-clamp-2">
                        {project.title}
                      </h3>
                      <p className="text-xs text-muted-foreground/80 font-sans">
                        {language === "en" ? "Client:" : "ক্লায়েন্ট:"}{" "}
                        <span className="text-foreground font-semibold">{project.client}</span>
                      </p>
                    </div>

                    <p className="text-sm text-muted-foreground leading-relaxed font-sans line-clamp-3 flex-1">
                      {project.summary}
                    </p>

                    {/* Tags */}
                    <div className="flex flex-wrap gap-1.5">
                      {project.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-full bg-primary/8 border border-primary/15 text-primary text-[10px] font-mono font-semibold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Footer actions */}
                    <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                        <RiCheckLine className="text-green-500 text-xs" />
                        {project.status}
                      </span>
                      {project.liveUrl ? (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary font-heading font-bold hover:underline transition-colors"
                        >
                          <RiExternalLinkLine className="text-xs" />
                          {language === "en" ? "Live Preview" : "লাইভ দেখুন"}
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground font-mono italic">
                          {language === "en" ? "NDA – No public link" : "NDA – লিংক নেই"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── What we offer strip ───────────────────────────────────────────── */}
      <section className="border-t border-border bg-card/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <p className="section-label">{language === "en" ? "Our Expertise" : "আমাদের দক্ষতা"}</p>
            <h2 className="section-heading">{language === "en" ? "What We Build" : "আমরা কী তৈরি করি"}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                id: "custom",
                icon: RiCodeSSlashLine,
                titleEn: "Custom Web Service",
                titleBn: "কাস্টম ওয়েব সার্ভিস",
                descEn: "Full-stack MERN / ASP.NET Core apps — REST APIs, real-time dashboards, SaaS, e-commerce.",
                descBn: "ফুল-স্ট্যাক MERN / ASP.NET Core — REST API, রিয়েল-টাইম ড্যাশবোর্ড, SaaS, ই-কমার্স।",
              },
              {
                id: "cms",
                icon: RiLayoutMasonryLine,
                titleEn: "CMS Web Service",
                titleBn: "সিএমএস ওয়েব সার্ভিস",
                descEn: "WordPress & Next.js CMS — fast, SEO-optimised, easy to manage for non-technical teams.",
                descBn: "WordPress ও Next.js — দ্রুত, SEO-বান্ধব, নন-টেকনিক্যাল টিমের জন্য সহজ।",
              },
              {
                id: "automation",
                icon: RiRobotLine,
                titleEn: "Automation Service",
                titleBn: "অটোমেশন সার্ভিস",
                descEn: "n8n & AI-powered workflows — CRM automation, WhatsApp bots, multi-step API pipelines.",
                descBn: "n8n ও AI ওয়ার্কফ্লো — CRM অটোমেশন, WhatsApp বট, API পাইপলাইন।",
              },
            ].map(({ id, icon: Icon, titleEn, titleBn, descEn, descBn }) => (
              <Link
                key={id}
                href={`/web-development?category=${id}`}
                className="technical-card flex flex-col gap-3 p-6 rounded-xl border border-border bg-card hover:border-primary/40 transition-all group"
              >
                <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/15 transition-colors">
                  <Icon className="text-primary text-xl" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm text-heading mb-1 group-hover:text-primary transition-colors">
                    {language === "bn" ? titleBn : titleEn}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {language === "bn" ? descBn : descEn}
                  </p>
                </div>
                <span className="mt-auto inline-flex items-center gap-1 text-xs text-primary font-semibold">
                  {language === "en" ? "Browse" : "দেখুন"} <RiArrowRightLine className="group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function WebDevelopmentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen pt-24 flex items-center justify-center bg-background text-muted-foreground text-sm">Loading…</div>}>
      <WebDevContent />
    </Suspense>
  );
}
