"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { toast } from "sonner";
import {
  RiArrowLeftLine,
  RiCalendarEventLine,
  RiTimeLine,
  RiMapPinLine,
  RiUserLine,
  RiTeamLine,
  RiCheckboxCircleLine,
  RiLinkedinBoxFill,
  RiExternalLinkLine,
  RiShareLine,
  RiCompass3Line,
} from "react-icons/ri";
import { seminarService } from "@/services/seminar.service";
import type { SeminarResponseDto, SeminarSpeaker } from "@/types";
import { useTranslation } from "@/hooks/useTranslation";

function getFallbackImage(title: string): string {
  const t = (title || "").toLowerCase();
  if (t.includes("bim") || t.includes("revit")) {
    return "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1200&auto=format&fit=crop&q=80";
  }
  if (t.includes("interior")) {
    return "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1200&auto=format&fit=crop&q=80";
  }
  if (t.includes("structure") || t.includes("construction") || t.includes("cost")) {
    return "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1200&auto=format&fit=crop&q=80";
  }
  return "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&auto=format&fit=crop&q=80";
}

function parseDateBadge(dateStr?: string | null) {
  if (!dateStr) return { month: "APR", day: "24", year: "2025" };
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    return {
      month: d.toLocaleString("en-US", { month: "short" }).toUpperCase(),
      day: d.getDate().toString(),
      year: d.getFullYear().toString(),
    };
  }
  const parts = dateStr.replace(",", "").split(" ");
  if (parts.length >= 3) {
    return {
      month: parts[0].slice(0, 3).toUpperCase(),
      day: parts[1],
      year: parts[2],
    };
  }
  return { month: "APR", day: "24", year: "2025" };
}

export default function SeminarDetailClient({ id }: { id: string }) {
  const { language } = useTranslation();

  const { data, isLoading, error } = useQuery({
    queryKey: ["public-seminar", id],
    queryFn: () => seminarService.getById(id),
  });

  const seminar: SeminarResponseDto | null | undefined = data?.data;

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success(language === "en" ? "Seminar link copied to clipboard!" : "সেমিনার লিংক কপি করা হয়েছে!");
    }
  };

  if (isLoading) {
    return (
      <div className="pt-24 pb-20 min-h-screen bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-pulse">
          <div className="h-6 bg-muted rounded w-48" />
          <div className="aspect-21/9 w-full bg-muted rounded-3xl" />
          <div className="h-10 bg-muted rounded w-3/4" />
          <div className="h-24 bg-muted rounded" />
        </div>
      </div>
    );
  }

  if (error || !seminar) {
    return (
      <div className="pt-24 pb-20 min-h-screen bg-background">
        <div className="max-w-xl mx-auto px-4 text-center py-16 space-y-4">
          <h2 className="text-2xl font-heading font-bold text-heading">
            {language === "en" ? "Seminar Not Found" : "সেমিনার পাওয়া যায়নি"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {language === "en"
              ? "The seminar you are looking for may have been archived, rescheduled, or removed."
              : "আপনি যে সেমিনারটি খুঁজছেন তা স্থানান্তরিত বা সমাপ্ত হয়ে থাকতে পারে।"}
          </p>
          <Link
            href="/seminars"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-sm hover:bg-primary/90 transition-all"
          >
            <RiArrowLeftLine />
            <span>{language === "en" ? "Back to All Seminars" : "সকল সেমিনারে ফিরুন"}</span>
          </Link>
        </div>
      </div>
    );
  }

  const coverImage = seminar.imageUrl || getFallbackImage(seminar.title);
  const titleStr = language === "bn" && seminar.titleBn ? seminar.titleBn : seminar.title;
  const dateStr = language === "bn" && seminar.dateTextBn ? seminar.dateTextBn : seminar.dateText;
  const timeStr = language === "bn" && seminar.timeTextBn ? seminar.timeTextBn : seminar.timeText;
  const locationStr = language === "bn" && seminar.locationBn ? seminar.locationBn : seminar.location;
  const dateBadge = parseDateBadge(seminar.scheduledAt || seminar.dateText);

  let speakers: SeminarSpeaker[] = [];
  try {
    if (seminar.speakersJson) speakers = JSON.parse(seminar.speakersJson);
  } catch {
    speakers = [];
  }

  const registered = seminar.registeredCount || 0;
  const capacity = seminar.capacity || 100;
  const seatsLeft = Math.max(0, capacity - registered);
  const capacityPercent = Math.min(100, Math.round((registered / capacity) * 100));
  const isUpcoming = seminar.status === "Upcoming" || !seminar.status;

  return (
    <div className="pt-24 pb-24 min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Breadcrumb & Navigation */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/seminars"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <RiArrowLeftLine className="text-base" />
            <span>{language === "en" ? "Back to All Seminars" : "সকল সেমিনারে ফিরুন"}</span>
          </Link>

          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/80 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
          >
            <RiShareLine className="text-sm" />
            <span>{language === "en" ? "Share" : "শেয়ার"}</span>
          </button>
        </div>

        {/* Featured Cover Photo Hero */}
        <div className="relative aspect-16/9 sm:aspect-21/9 w-full rounded-3xl overflow-hidden border border-border/80 shadow-md bg-muted">
          <img
            src={coverImage}
            alt={titleStr}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />

          {/* Floating Date Card Badge */}
          <div className="absolute top-4 left-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-lg border border-white/20 p-2 sm:p-2.5 text-center min-w-[62px] sm:min-w-[70px]">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-500 font-mono">
              {dateBadge.month}
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-none my-0.5 font-mono">
              {dateBadge.day}
            </div>
            <div className="text-[10px] font-bold text-slate-400 font-mono">
              {dateBadge.year}
            </div>
          </div>

          {/* Bottom Badges Overlay */}
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-white">
            <div className="flex flex-wrap items-center gap-2">
              {seminar.isFree ? (
                <span className="px-3 py-1 rounded-md bg-emerald-600 font-mono text-xs font-bold uppercase tracking-wider shadow-sm">
                  {language === "bn" ? "ফ্রি সেমিনার" : "FREE SEMINAR"}
                </span>
              ) : (
                <span className="px-3 py-1 rounded-md bg-amber-600 font-mono text-xs font-bold uppercase tracking-wider shadow-sm">
                  {language === "bn" ? "পেইড সেমিনার" : "PAID SEMINAR"}
                </span>
              )}

              {seminar.seminarType && (
                <span className="px-3 py-1 rounded-md bg-slate-900/80 backdrop-blur-xs font-mono text-xs font-bold text-sky-300 border border-sky-400/30">
                  {seminar.seminarType}
                </span>
              )}

              <span
                className={`px-3 py-1 rounded-md font-mono text-xs font-bold uppercase tracking-wider ${
                  seminar.status === "Completed"
                    ? "bg-sky-600"
                    : seminar.status === "Cancelled"
                    ? "bg-rose-600"
                    : "bg-emerald-600"
                }`}
              >
                {seminar.status || "Upcoming"}
              </span>
            </div>
          </div>
        </div>

        {/* Seminar Title & Meta Header */}
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-heading font-bold text-heading tracking-tight leading-tight">
            {titleStr}
          </h1>
          {seminar.titleBn && language === "en" && (
            <p className="text-base text-muted-foreground font-sans font-medium">
              {seminar.titleBn}
            </p>
          )}
          {seminar.description && (
            <p className="text-sm sm:text-base text-muted-foreground font-sans leading-relaxed pt-1">
              {seminar.description}
            </p>
          )}
        </div>

        {/* Key Info Grid: Date, Venue, Capacity */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Date & Time */}
          <div className="bg-card border border-border/80 rounded-2xl p-5 shadow-xs space-y-2">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-xl">
              <RiCalendarEventLine />
            </div>
            <div>
              <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Date &amp; Time</div>
              <div className="text-sm font-bold text-heading mt-0.5">{dateStr}</div>
              <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                <RiTimeLine className="text-xs" />
                <span>{timeStr}</span>
              </div>
            </div>
          </div>

          {/* Location & Join Link */}
          <div className="bg-card border border-border/80 rounded-2xl p-5 shadow-xs space-y-2">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-xl">
              <RiMapPinLine />
            </div>
            <div>
              <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Venue / Platform</div>
              <div className="text-sm font-bold text-heading mt-0.5">{locationStr}</div>
              {seminar.joinUrl && isUpcoming ? (
                <a
                  href={seminar.joinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline font-bold inline-flex items-center gap-1 mt-0.5"
                >
                  <RiExternalLinkLine />
                  <span>Join Session (Zoom)</span>
                </a>
              ) : (
                <div className="text-xs text-muted-foreground mt-0.5">
                  {seminar.seminarType === "Online" ? "Online Link available upon registration" : "Physical Venue"}
                </div>
              )}
            </div>
          </div>

          {/* Registration Stats */}
          <div className="bg-card border border-border/80 rounded-2xl p-5 shadow-xs space-y-2">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-xl">
              <RiTeamLine />
            </div>
            <div>
              <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Registration Capacity</div>
              <div className="flex items-baseline justify-between mt-0.5">
                <span className="text-sm font-bold text-heading">{registered} / {capacity} seats</span>
                <span className="text-xs font-mono font-bold text-emerald-600">{seatsLeft} remaining</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2 mt-2 overflow-hidden">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-500"
                  style={{ width: `${capacityPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Description */}
        <div className="bg-card border border-border/80 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
          <h2 className="text-xl sm:text-2xl font-heading font-bold text-heading">
            {language === "en" ? "About This Seminar" : "সেমিনার সম্পর্কিত বিবরণ"}
          </h2>
          <div className="text-sm sm:text-base text-foreground/90 font-sans leading-relaxed whitespace-pre-line space-y-3">
            {seminar.fullDescription || seminar.description || "Detailed agenda, technical prerequisites, and presentation slides will be shared with all registered participants prior to the session."}
          </div>
        </div>

        {/* Featured Speakers */}
        {speakers.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-heading font-bold text-heading">
              {language === "en" ? "Featured Industry Speakers" : "বিশেষজ্ঞ বক্তাবৃন্দ"}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {speakers.map((spk, idx) => (
                <div
                  key={idx}
                  className="bg-card border border-border/80 rounded-2xl p-4 sm:p-5 flex items-center gap-4 shadow-xs"
                >
                  {spk.avatarUrl ? (
                    <img
                      src={spk.avatarUrl}
                      alt={spk.name}
                      className="w-16 h-16 rounded-2xl object-cover border border-border shrink-0 shadow-xs"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center text-2xl text-muted-foreground shrink-0">
                      <RiUserLine />
                    </div>
                  )}

                  <div className="flex-1 min-w-0 space-y-1">
                    <h4 className="font-heading font-bold text-base text-heading truncate">
                      {spk.name}
                    </h4>
                    <p className="text-xs text-muted-foreground font-sans line-clamp-2">
                      {spk.role || "Technical Speaker"}
                    </p>
                    {spk.linkedinUrl && (
                      <a
                        href={spk.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#0A66C2] hover:underline font-semibold pt-1"
                      >
                        <RiLinkedinBoxFill className="text-base" />
                        <span>LinkedIn Profile</span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Registration Call to Action Card */}
        <div className="bg-primary/5 border border-primary/20 rounded-3xl p-6 sm:p-8 text-center space-y-4">
          <div className="max-w-xl mx-auto space-y-2">
            <h3 className="text-xl sm:text-2xl font-heading font-bold text-heading">
              {isUpcoming
                ? language === "en"
                  ? "Reserve Your Seat Today"
                  : "আপনার আসন সংরক্ষণ করুন"
                : language === "en"
                ? "This Seminar has Concluded"
                : "এই সেমিনারটি ইতিমধ্যে সম্পন্ন হয়েছে"}
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {isUpcoming
                ? language === "en"
                  ? "Complete the quick registration form to receive meeting link, agenda details, and reference materials."
                  : "মিটিং লিংক ও প্রয়োজনীয় নির্দেশিকা পেতে দ্রুত নিবন্ধন ফরমটি পূরণ করুন।"
                : language === "en"
                ? "Explore our upcoming technical seminars or professional training programs."
                : "আমাদের আসন্ন অন্যান্য সেমিনার ও কোর্সসমূহ দেখুন।"}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {isUpcoming && seminar.formUrl && (
              <a
                href={seminar.formUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-heading font-bold text-sm sm:text-base shadow-md hover:shadow-lg transition-all hover:scale-102"
              >
                <span>{language === "bn" ? "এখনই নিবন্ধন করুন" : "Register for this Seminar"}</span>
                <RiExternalLinkLine className="text-lg" />
              </a>
            )}

            <Link
              href="/seminars"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl border border-border bg-card text-heading hover:text-primary font-heading font-bold text-sm sm:text-base shadow-2xs hover:bg-muted/50 transition-all"
            >
              <RiCompass3Line className="text-lg text-primary" />
              <span>{language === "en" ? "Explore More Seminars" : "আরও সেমিনার দেখুন"}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
