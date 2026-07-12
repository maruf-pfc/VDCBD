"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import {
  RiArrowLeftLine,
  RiBuildingLine,
  RiCalendarLine,
  RiMapPinLine,
  RiUserLine,
  RiFlagLine,
  RiDoubleQuotesL,
} from "react-icons/ri";
import { projectService } from "@/services/project.service";
import { VideoPlayer } from "@/components/video-player";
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
  const [activeImage, setActiveImage] = useState<string>("");
  const { t, language } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: ["project", id],
    queryFn: () => projectService.getById(id),
    enabled: !!id,
  });

  const project = data?.data;

  useEffect(() => {
    if (project) {
      setActiveImage(project.imageUrl || "");
    }
  }, [project]);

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
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-opacity shadow-sm cursor-pointer"
        >
          <RiArrowLeftLine /> {language === "en" ? "Back to Interior Showcase" : "পোর্টফোলিওতে ফিরে যান"}
        </Link>
      </div>
    );
  }

  // Handle secondary images list
  const galleryImages = project.secondaryImages
    ? [project.imageUrl, ...project.secondaryImages.split(",").map(img => img.trim())].filter(Boolean) as string[]
    : project.imageUrl
    ? [project.imageUrl]
    : [];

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
    <div className="min-h-screen pt-20 bg-[#FAFAFA] text-foreground">
      <title>{`${project.title} | Victory Design & Construction Ltd`}</title>
      
      {/* Back Button Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <Link
          href="/interior"
          className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-muted-foreground hover:text-foreground transition-colors group uppercase tracking-wider cursor-pointer"
        >
          <RiArrowLeftLine className="group-hover:-translate-x-0.5 transition-transform" />
          {language === "en" ? "Back to Interior Showcase" : "ইন্টেরিয়র পোর্টফোলিওতে ফিরে যান"}
        </Link>
      </div>

      {/* Hero Showcase (Interactive Gallery + Description) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          
          {/* Left Side: Images Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative h-[300px] sm:h-[450px] rounded border border-border/80 overflow-hidden bg-muted shadow-sm blueprint-corners">
              <div className="blueprint-corners-inner" />
              {activeImage ? (
                <div
                  className="w-full h-full bg-cover bg-center transition-all duration-500"
                  style={{ backgroundImage: `url(${activeImage})` }}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                  <RiBuildingLine className="text-7xl text-primary/30" />
                </div>
              )}
              <div className="absolute top-4 left-4 z-10">
                <span className="px-3 py-1 rounded bg-primary/95 text-primary-foreground text-[10px] font-mono font-bold uppercase tracking-wider shadow-sm">
                  {project.category || (language === "en" ? "Interior Design" : "ইন্টেরিয়র ডিজাইন")}
                </span>
              </div>
            </div>

            {/* Gallery Thumbs */}
            {galleryImages.length > 1 && (
              <div className="flex gap-3 overflow-x-auto py-1 shrink-0">
                {galleryImages.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setActiveImage(img)}
                    className={`relative w-24 h-16 rounded overflow-hidden border transition-all cursor-pointer shrink-0 ${
                      activeImage === img ? "border-primary shadow-sm scale-98" : "border-border/60 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <div className="w-full h-full bg-cover bg-center" style={{ backgroundImage: `url(${img})` }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Side: Title, Status, and Overview */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <span className={`inline-flex px-2.5 py-0.5 rounded border text-[10px] font-mono font-bold uppercase tracking-wider bg-card ${getStatusColor(project.status)}`}>
                {getStatusText(project.status)}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-heading tracking-tight leading-tight font-heading">
                {project.title}
              </h1>
            </div>

            <div className="p-6 rounded border border-border bg-card space-y-5 shadow-sm blueprint-corners">
              <div className="blueprint-corners-inner" />
              <h3 className="font-heading font-bold text-xs text-heading uppercase tracking-wider border-b border-border/60 pb-2">
                {language === "en" ? "Project Quick Facts" : "প্রজেক্টের মূল তথ্য"}
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { icon: RiUserLine, label: language === "en" ? "Client Partner" : "ক্লায়েন্ট পার্টনার", value: project.clientName },
                  { icon: RiMapPinLine, label: language === "en" ? "Site Location" : "প্রজেক্টের অবস্থান", value: project.location },
                  { icon: RiBuildingLine, label: language === "en" ? "Practice Area" : "কাজের ধরণ", value: project.category },
                  {
                    icon: RiCalendarLine,
                    label: language === "en" ? "Completion" : "সম্পন্নের তারিখ",
                    value: project.completionDate
                      ? new Date(project.completionDate).toLocaleDateString(language === "en" ? "en-BD" : "bn-BD", { year: "numeric", month: "long" })
                      : null
                  },
                  { icon: RiFlagLine, label: language === "en" ? "Project Status" : "প্রজেক্টের অবস্থা", value: getStatusText(project.status) }
                ].map(({ icon: Icon, label, value }) =>
                  value ? (
                    <div key={label} className="flex gap-2.5 items-start">
                      <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center shrink-0">
                        <Icon className="text-primary text-sm" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider font-mono">{label}</p>
                        <p className="text-xs font-semibold text-foreground truncate">{value}</p>
                      </div>
                    </div>
                  ) : null
                )}
              </div>

              <div className="pt-4 border-t border-border/60">
                <Link
                  href="/contact"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-95 transition-all shadow-sm cursor-pointer"
                >
                  {language === "en" ? "Consult Us on This Project" : "এই প্রজেক্ট নিয়ে পরামর্শ করুন"}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Narrative Description & Video Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* About Narrative */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-heading font-heading uppercase tracking-wider border-b border-border/60 pb-2">
                {language === "en" ? "Project Profile" : "প্রজেক্ট প্রোফাইল"}
              </h2>
              <p className="text-muted-foreground leading-relaxed text-sm whitespace-pre-line font-sans">
                {project.description}
              </p>
            </div>

            {/* Client Testimonial / Review */}
            {project.clientReview && (
              <div className="relative p-6 rounded border border-primary/20 bg-primary/[0.01] space-y-4 overflow-hidden blueprint-corners">
                <div className="blueprint-corners-inner" />
                <RiDoubleQuotesL className="absolute right-4 top-4 text-primary/5 text-6xl pointer-events-none" />
                <div className="space-y-2 relative">
                  <p className="text-xs font-medium text-foreground italic leading-relaxed font-sans">
                    &ldquo;{project.clientReview}&rdquo;
                  </p>
                  {project.clientReviewerName && (
                    <div className="pt-2">
                      <h4 className="font-bold text-xs text-primary">{project.clientReviewerName}</h4>
                      <p className="text-[9px] text-muted-foreground font-mono uppercase font-bold tracking-wider">
                        {language === "en" ? "Client Representative" : "ক্লায়েন্ট প্রতিনিধি"}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Premium Video Showcase */}
          {project.videoUrl && (
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-lg font-bold text-heading font-heading uppercase tracking-wider border-b border-border/60 pb-2">
                {language === "en" ? "Video Walkthrough" : "ভিডিও ওয়াকথ্রু"}
              </h2>
              
              <div className="relative rounded border border-border/80 overflow-hidden bg-black shadow-sm aspect-video group blueprint-corners">
                <div className="blueprint-corners-inner" />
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

                  return (
                    <VideoPlayer videoUrl={project.videoUrl} title={project.title} />
                  );
                })()}
              </div>
              {!getYouTubeEmbedUrl(project.videoUrl) && !getVimeoEmbedUrl(project.videoUrl) && (
                <p className="text-[10px] text-muted-foreground text-center font-mono">
                  {language === "en" 
                    ? "* Note: Video download has been disabled to protect copyright." 
                    : "* নোট: কপিরাইট সুরক্ষার স্বার্থে ভিডিও ডাউনলোড সুবিধা নিষ্ক্রিয় রয়েছে।"}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
