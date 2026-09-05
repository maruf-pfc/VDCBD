"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import {
  RiArrowLeftLine,
  RiBuildingLine,
  RiCalendarLine,
  RiMapPin2Fill,
  RiUserLine,
  RiFlagLine,
  RiDoubleQuotesL,
  RiPhoneLine,
  RiMailLine,
  RiArrowRightLine,
  RiCheckDoubleLine,
  RiPushpinFill,
  RiPaintBrushLine,
} from "react-icons/ri";
import { projectService } from "@/services/project.service";
import { VideoPlayer } from "@/components/video-player";
import ProjectPhotoCollage from "@/components/project-photo-collage";
import FloatingProjectPin from "@/components/floating-project-pin";
import ProjectConsultationCta from "@/components/project-consultation-cta";
import ProjectConceptSpec from "@/components/project-concept-spec";
import ProjectTestimonialCard from "@/components/project-testimonial-card";
import { useTranslation } from "@/hooks/useTranslation";

const getYouTubeEmbedUrl = (url: string) => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return `https://www.youtube.com/embed/${match[2]}?autoplay=0&rel=0`;
  }
  return null;
};

const getVimeoEmbedUrl = (url: string) => {
  const regExp = /vimeo\.com\/(?:video\/)?([0-9]+)/;
  const match = url.match(regExp);
  if (match) {
    return `https://player.vimeo.com/video/${match[1]}`;
  }
  return null;
};

export default function InteriorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { language } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: ["project", id],
    queryFn: () => projectService.getById(id),
    enabled: !!id,
  });

  const project = data?.data;

  if (isLoading) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center bg-[#FAFAFA]">
        <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin mb-4" />
        <p className="text-muted-foreground text-xs font-mono font-bold uppercase tracking-wider">
          {language === "en" ? "Loading interior details..." : "ইন্টেরিয়র প্রজেক্ট লোড হচ্ছে..."}
        </p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center text-center px-4 bg-[#FAFAFA]">
        <div className="w-16 h-16 rounded bg-red-500/10 flex items-center justify-center mb-4">
          <RiBuildingLine className="text-red-500 text-3xl" />
        </div>
        <h2 className="font-heading text-lg font-bold text-heading mb-2">
          {language === "en" ? "Interior Project Not Found" : "ইন্টেরিয়র প্রজেক্টটি খুঁজে পাওয়া যায়নি"}
        </h2>
        <p className="text-muted-foreground text-xs max-w-xs mb-6 leading-relaxed">
          {language === "en"
            ? "The interior project you are looking for might have been removed or is temporarily unavailable."
            : "আপনার অনুসন্ধানকৃত প্রজেক্টটি হয়তো সরিয়ে ফেলা হয়েছে অথবা সাময়িকভাবে অনুপলব্ধ রয়েছে।"}
        </p>
        <Link
          href="/interior"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-opacity shadow-sm cursor-pointer"
        >
          <RiArrowLeftLine /> {language === "en" ? "Back to Interior Showcase" : "পোর্টফোলিওতে ফিরে যান"}
        </Link>
      </div>
    );
  }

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
        return "bg-emerald-500/10 text-emerald-600 border-emerald-500/30";
      case "ongoing":
      case "running":
        return "bg-amber-500/10 text-amber-600 border-amber-500/30";
      case "upcoming":
        return "bg-blue-500/10 text-blue-600 border-blue-500/30";
      default:
        return "bg-emerald-500/10 text-emerald-600 border-emerald-500/30";
    }
  };

  const completionFormatted = project.completionDate
    ? new Date(project.completionDate).toLocaleDateString(language === "en" ? "en-BD" : "bn-BD", {
        year: "numeric",
        month: "long",
      })
    : language === "en"
    ? "April 2026"
    : "এপ্রিল ২০২৬";

  // Schema.org JSON-LD Structured Data for SEO
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    "name": project.title,
    "description": project.description,
    "image": project.imageUrl,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": project.location || "Dhaka",
      "addressCountry": "BD"
    },
    "provider": {
      "@type": "Organization",
      "name": "Victory Design & Construction (VDCBD)",
      "url": "https://vtclbd.com"
    }
  };

  return (
    <article className="min-h-screen pt-20 bg-[#FAFAFA] text-foreground font-sans">
      {/* Dynamic SEO Meta */}
      <title>{`${project.title} | Interior Portfolio | Victory Design & Construction`}</title>
      <meta name="description" content={project.description?.slice(0, 160)} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        {/* Back Navigation Bar */}
        <div>
          <Link
            href="/interior"
            className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-muted-foreground hover:text-primary transition-colors group uppercase tracking-wider cursor-pointer"
          >
            <RiArrowLeftLine className="group-hover:-translate-x-1 transition-transform text-sm" />
            {language === "en" ? "Back to Interior Showcase" : "ইন্টেরিয়র পোর্টফোলিওতে ফিরে যান"}
          </Link>
        </div>

        {/* ── 1. COMPACT, CLEAN & MINIMAL HEADER ──────────── */}
        <header className="bg-card rounded-2xl border border-border/80 p-5 sm:p-6 shadow-xs space-y-4">
          {/* Top Row: Title + Pinned Location Badge */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider ${getStatusColor(
                    project.status
                  )}`}
                >
                  <RiCheckDoubleLine className="text-xs" />
                  {getStatusText(project.status)}
                </span>

                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-mono font-bold uppercase tracking-wider">
                  <RiPaintBrushLine className="text-xs" />
                  {project.category || (language === "en" ? "Interior Design" : "ইন্টেরিয়র ডিজাইন")}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-heading tracking-tight font-heading leading-tight truncate">
                {project.title}
              </h1>
            </div>

            {/* Location Pill */}
            {project.location && (
              <div className="flex items-center gap-1.5 self-start md:self-auto bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/30 text-rose-700 px-3.5 py-1.5 rounded-full transition-all shadow-xs group">
                <RiMapPin2Fill className="text-rose-600 text-xs shrink-0 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-semibold tracking-tight text-rose-800">
                  {project.location}
                </span>
              </div>
            )}
          </div>

          {/* Minimal Horizontal Quick Facts Bar */}
          <div className="pt-3 border-t border-border/60 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            {project.clientName && (
              <div className="flex items-center gap-1.5">
                <RiUserLine className="text-primary text-xs shrink-0" />
                <span className="font-mono text-[10px] uppercase font-bold text-muted-foreground/80">
                  {language === "en" ? "Client:" : "ক্লায়েন্ট:"}
                </span>
                <span className="font-semibold text-foreground">{project.clientName}</span>
              </div>
            )}

            {project.category && (
              <div className="flex items-center gap-1.5">
                <RiBuildingLine className="text-primary text-xs shrink-0" />
                <span className="font-mono text-[10px] uppercase font-bold text-muted-foreground/80">
                  {language === "en" ? "Practice:" : "কাজের ধরণ:"}
                </span>
                <span className="font-semibold text-foreground">{project.category}</span>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <RiCalendarLine className="text-primary text-xs shrink-0" />
              <span className="font-mono text-[10px] uppercase font-bold text-muted-foreground/80">
                {language === "en" ? "Completion:" : "তারিখ:"}
              </span>
              <span className="font-semibold text-foreground">{completionFormatted}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <RiFlagLine className="text-primary text-xs shrink-0" />
              <span className="font-mono text-[10px] uppercase font-bold text-muted-foreground/80">
                {language === "en" ? "Status:" : "অবস্থা:"}
              </span>
              <span className="font-semibold text-emerald-600">{getStatusText(project.status)}</span>
            </div>
          </div>
        </header>

        {/* ── 2. MULTI-IMAGE GALLERY COLLAGE VIEW (AS REQUESTED) ─────────────── */}
        <section aria-label="Interior Design Photo Gallery" className="space-y-6">
          <ProjectPhotoCollage projectTitle={project.title} />
        </section>

        {/* ── 3. PROJECT DETAILS NARRATIVE & FEEDBACK SECTION ────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Narrative & Specifications */}
          <div className={`space-y-6 ${project.videoUrl ? "lg:col-span-7" : "lg:col-span-12"}`}>
            {/* Concept & Space Planning UI Card */}
            <ProjectConceptSpec
              description={
                project.description ||
                (language === "en"
                  ? "Complete interior transformation of a 3500 sq ft luxury apartment. Minimalist Scandinavian design, custom joinery, automated blinds, and premium Italian marble finishing throughout."
                  : "৩৫০০ বর্গফুটের লাক্সারি অ্যাপার্টমেন্টের সম্পূর্ণ ইন্টেরিয়র মেকওভার। মিনিমালিস্ট স্ক্যান্ডিনেভিয়ান ডিজাইন, কাস্টম জয়নারি, অটোমেটেড ব্লাইন্ডস এবং প্রিমিয়াম ইতালিয়ান মার্বেল ফিনিশিং।")
              }
              type="interior"
              language={language}
            />

            {/* Client Endorsement UI Testimonial Card */}
            <ProjectTestimonialCard
              quote={project.clientReview}
              reviewerName={project.clientReviewerName}
              projectTitle={project.title}
              language={language}
            />
          </div>

          {/* Video Walkthrough Player */}
          {project.videoUrl ? (
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-card rounded-2xl border border-border/80 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-heading font-heading uppercase tracking-wider">
                    {language === "en" ? "Video Walkthrough" : "ভিডিও ওয়াকথ্রু"}
                  </h3>
                  <span className="text-[10px] font-mono text-muted-foreground uppercase">HD Preview</span>
                </div>

                <div className="relative rounded-xl overflow-hidden bg-black shadow-inner aspect-video">
                  {(() => {
                    const ytUrl = getYouTubeEmbedUrl(project.videoUrl);
                    const vimeoUrl = getVimeoEmbedUrl(project.videoUrl);

                    if (ytUrl) {
                      return (
                        <iframe
                          src={ytUrl}
                          className="w-full h-full object-cover"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          title={project.title}
                        />
                      );
                    }

                    if (vimeoUrl) {
                      return (
                        <iframe
                          src={vimeoUrl}
                          className="w-full h-full object-cover"
                          allow="autoplay; fullscreen; picture-in-picture"
                          allowFullScreen
                          title={project.title}
                        />
                      );
                    }

                    return <VideoPlayer videoUrl={project.videoUrl} title={project.title} />;
                  })()}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* ── 4. MODERN ARCHITECTURAL & INTERIOR CONSULTATION CTA ────────────────── */}
        <ProjectConsultationCta
          projectTitle={project.title}
          category={project.category}
          location={project.location}
          type="interior"
          language={language}
        />
      </div>

      {/* Floating Animated Location Badge (Minimized into side pill while scrolling) */}
      <FloatingProjectPin
        title={project.title}
        location={project.location || "Dhaka, Bangladesh"}
        clientName={project.clientName}
        category={project.category}
        completionDate={completionFormatted}
        status={project.status}
        language={language}
      />
    </article>
  );
}
