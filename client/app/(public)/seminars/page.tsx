"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  RiSearchLine,
  RiCalendarEventLine,
  RiTimeLine,
  RiMapPinLine,
  RiArrowRightLine,
  RiUserLine,
  RiFilter3Line,
  RiCloseLine,
  RiVideoLine,
  RiBuildingLine,
} from "react-icons/ri";
import { seminarService } from "@/services/seminar.service";
import type { SeminarResponseDto, SeminarSpeaker } from "@/types";
import { useTranslation } from "@/hooks/useTranslation";

function getFallbackImage(title: string): string {
  const t = (title || "").toLowerCase();
  if (t.includes("bim") || t.includes("revit")) {
    return "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80";
  }
  if (t.includes("interior")) {
    return "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&auto=format&fit=crop&q=80";
  }
  if (t.includes("structure") || t.includes("construction") || t.includes("cost")) {
    return "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80";
  }
  return "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80";
}

export default function SeminarsPage() {
  const { language } = useTranslation();

  // Filters state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [pricingFilter, setPricingFilter] = useState<string>("all"); // "all" | "free" | "paid"
  const [typeFilter, setTypeFilter] = useState<string>("all"); // "all" | "Online" | "Hybrid" | "In-Person"

  const { data, isLoading } = useQuery({
    queryKey: ["public-seminars-all"],
    queryFn: () => seminarService.getAll(false),
  });

  const allSeminars: SeminarResponseDto[] = data?.data ?? [];

  // Filter logic
  const filteredSeminars = useMemo(() => {
    return allSeminars.filter((item) => {
      // Search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q) || (item.titleBn || "").toLowerCase().includes(q);
        const matchesLocation = item.location.toLowerCase().includes(q) || (item.locationBn || "").toLowerCase().includes(q);
        const matchesDesc = (item.description || "").toLowerCase().includes(q);
        if (!matchesTitle && !matchesLocation && !matchesDesc) return false;
      }

      // Status
      if (statusFilter !== "all") {
        if (item.status?.toLowerCase() !== statusFilter.toLowerCase()) return false;
      }

      // Pricing
      if (pricingFilter === "free" && !item.isFree) return false;
      if (pricingFilter === "paid" && item.isFree) return false;

      // Type
      if (typeFilter !== "all") {
        if (item.seminarType?.toLowerCase() !== typeFilter.toLowerCase()) return false;
      }

      return true;
    });
  }, [allSeminars, search, statusFilter, pricingFilter, typeFilter]);

  const hasActiveFilters = search || statusFilter !== "all" || pricingFilter !== "all" || typeFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setPricingFilter("all");
    setTypeFilter("all");
  };

  return (
    <div className="pt-24 pb-20 min-h-screen bg-background">
      <title>{language === "en" ? "Seminars & Webinars | Victory Design & Construction" : "সেমিনার ও কর্মশালা | ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}</title>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Page Header */}
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary font-mono text-xs font-bold uppercase tracking-wider">
            <RiVideoLine className="text-sm" />
            <span>{language === "en" ? "VDCBD Knowledge Sessions" : "ভিডিসিবির জ্ঞানমূলক অধিবেশন"}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold text-heading tracking-tight leading-tight">
            {language === "en" ? (
              <>
                Technical Seminars &amp; <span className="text-primary">Live Webinars</span>
              </>
            ) : (
              <>
                টেকনিক্যাল সেমিনার ও <span className="text-primary">লাইভ ওয়েবিনার</span>
              </>
            )}
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground font-sans max-w-2xl mx-auto">
            {language === "en"
              ? "Gain actionable insights on modern construction techniques, BNBC code compliance, BIM engineering, and structural design directly from practicing engineers."
              : "আধুনিক নির্মাণ কৌশল, বিএনবিসি কোড পরিপালন, বিআইএম মডেলিং এবং স্ট্রাকচারাল ডিজাইনের বাস্তব অভিজ্ঞতা অর্জন করুন।"
            }
          </p>
        </div>

        {/* Filter and Search Bar */}
        <div className="bg-card border border-border/80 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative flex-1">
              <RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-base" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={language === "en" ? "Search seminars by title, topic, or venue..." : "সেমিনার বা বিষয়বস্তু দিয়ে খুঁজুন..."}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-sans"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-sm"
                >
                  <RiCloseLine />
                </button>
              )}
            </div>

            {/* Quick Status Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-muted/50 rounded-xl overflow-x-auto text-xs font-semibold shrink-0">
              {[
                { id: "all", labelEn: "All", labelBn: "সব" },
                { id: "Upcoming", labelEn: "Upcoming", labelBn: "আসন্ন" },
                { id: "Completed", labelEn: "Completed", labelBn: "সম্পন্ন" },
                { id: "Cancelled", labelEn: "Cancelled", labelBn: "বাতিল" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg transition-all shrink-0 ${
                    statusFilter === tab.id
                      ? "bg-primary text-primary-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {language === "en" ? tab.labelEn : tab.labelBn}
                </button>
              ))}
            </div>
          </div>

          {/* Secondary Filters: Pricing & Type */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/50 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-muted-foreground">Fee:</span>
                <select
                  value={pricingFilter}
                  onChange={(e) => setPricingFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground font-medium focus:outline-none"
                >
                  <option value="all">All Fees (সকল)</option>
                  <option value="free">Free Only (ফ্রি)</option>
                  <option value="paid">Paid Only (পেইড)</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-bold text-muted-foreground">Type:</span>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-foreground font-medium focus:outline-none"
                >
                  <option value="all">All Types (সকল ধরন)</option>
                  <option value="Online">Online (Zoom)</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="In-Person">In-Person</option>
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="px-2.5 py-1.5 text-primary hover:underline font-bold flex items-center gap-1"
                >
                  <RiCloseLine /> Clear Filters
                </button>
              )}
            </div>

            <div className="font-mono text-muted-foreground">
              Showing <span className="font-bold text-foreground">{filteredSeminars.length}</span> seminars
            </div>
          </div>
        </div>

        {/* Seminar Cards Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="bg-card border border-border rounded-2xl p-4 space-y-4 animate-pulse">
                <div className="w-full h-44 bg-muted rounded-xl" />
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-3 bg-muted rounded w-1/2" />
                <div className="h-8 bg-muted rounded" />
              </div>
            ))}
          </div>
        ) : filteredSeminars.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl p-12 text-center space-y-4 max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto text-2xl text-muted-foreground">
              <RiFilter3Line />
            </div>
            <h3 className="text-lg font-bold text-heading">No Seminars Match Your Criteria</h3>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Try adjusting your search keywords, status tabs, or clear active filters to discover upcoming sessions.
            </p>
            <button
              onClick={clearFilters}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-sm hover:bg-primary/90 transition-all"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSeminars.map((seminar) => {
              const coverImg = seminar.imageUrl || getFallbackImage(seminar.title);
              const titleStr = language === "bn" && seminar.titleBn ? seminar.titleBn : seminar.title;
              const dateStr = language === "bn" && seminar.dateTextBn ? seminar.dateTextBn : seminar.dateText;
              const timeStr = language === "bn" && seminar.timeTextBn ? seminar.timeTextBn : seminar.timeText;
              const locationStr = language === "bn" && seminar.locationBn ? seminar.locationBn : seminar.location;

              let parsedSpeakers: SeminarSpeaker[] = [];
              try {
                if (seminar.speakersJson) parsedSpeakers = JSON.parse(seminar.speakersJson);
              } catch {
                parsedSpeakers = [];
              }

              const isUpcoming = seminar.status === "Upcoming" || !seminar.status;

              return (
                <div
                  key={seminar.id}
                  className="group bg-card border border-border/80 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-primary/40 transition-all duration-300 flex flex-col"
                >
                  {/* Cover Photo Container */}
                  <Link href={`/seminars/${seminar.id}`} className="block relative aspect-video w-full overflow-hidden bg-muted">
                    <img
                      src={coverImg}
                      alt={titleStr}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Top Badges */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                      {/* Free / Paid */}
                      {seminar.isFree ? (
                        <span className="px-2.5 py-1 rounded-md bg-emerald-700/90 backdrop-blur-xs text-white text-[10px] font-mono font-bold uppercase tracking-wider shadow-sm">
                          {language === "bn" ? "ফ্রি সেমিনার" : "FREE SEMINAR"}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-md bg-amber-700/90 backdrop-blur-xs text-white text-[10px] font-mono font-bold uppercase tracking-wider shadow-sm">
                          {language === "bn" ? "পেইড সেমিনার" : "PAID SEMINAR"}
                        </span>
                      )}

                      {/* Status Badge */}
                      <span
                        className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider shadow-sm backdrop-blur-xs ${
                          seminar.status === "Completed"
                            ? "bg-sky-700/90 text-white"
                            : seminar.status === "Cancelled"
                            ? "bg-rose-700/90 text-white"
                            : "bg-emerald-600/90 text-white"
                        }`}
                      >
                        {seminar.status || "Upcoming"}
                      </span>
                    </div>

                    {/* Bottom-right Seminar Type */}
                    {seminar.seminarType && (
                      <div className="absolute bottom-2.5 right-2.5 pointer-events-none">
                        <span className="px-2 py-0.5 rounded-md bg-slate-900/80 backdrop-blur-xs text-white font-mono text-[10px] font-bold">
                          {seminar.seminarType}
                        </span>
                      </div>
                    )}
                  </Link>

                  {/* Card Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      {/* Date & Time */}
                      <div className="flex items-center gap-2 text-xs font-mono text-primary font-semibold">
                        <RiCalendarEventLine className="text-sm shrink-0" />
                        <span>{dateStr}</span>
                        <span>•</span>
                        <span className="text-muted-foreground">{timeStr}</span>
                      </div>

                      {/* Title */}
                      <Link href={`/seminars/${seminar.id}`} className="block">
                        <h3 className="font-heading font-bold text-base sm:text-lg text-heading group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                          {titleStr}
                        </h3>
                      </Link>

                      {/* Short Description */}
                      {seminar.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2 font-sans leading-relaxed">
                          {seminar.description}
                        </p>
                      )}

                      {/* Venue / Location */}
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium pt-1">
                        <RiMapPinLine className="text-primary text-sm shrink-0" />
                        <span className="truncate">{locationStr}</span>
                      </div>
                    </div>

                    {/* Speakers & Action Footer */}
                    <div className="pt-3 border-t border-border/60 space-y-3">
                      {/* Speakers Preview */}
                      {parsedSpeakers.length > 0 && (
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[11px] font-bold text-muted-foreground">Speaker:</span>
                          <div className="flex items-center gap-2">
                            {parsedSpeakers[0].avatarUrl ? (
                              <img
                                src={parsedSpeakers[0].avatarUrl}
                                alt={parsedSpeakers[0].name}
                                className="w-5 h-5 rounded-full object-cover border border-border"
                              />
                            ) : (
                              <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[10px] text-muted-foreground">
                                <RiUserLine />
                              </div>
                            )}
                            <span className="font-semibold text-foreground truncate max-w-[150px]">
                              {parsedSpeakers[0].name}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Action Button */}
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/seminars/${seminar.id}`}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border/80 hover:border-primary text-heading hover:text-primary text-xs font-heading font-bold transition-all shadow-2xs hover:bg-muted/40"
                        >
                          <span>{language === "bn" ? "বিস্তারিত দেখুন" : "View Details"}</span>
                        </Link>

                        {isUpcoming && seminar.formUrl && (
                          <a
                            href={seminar.formUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-heading font-bold shadow-xs hover:shadow-md transition-all shrink-0"
                          >
                            <span>{language === "bn" ? "নিবন্ধন" : "Register"}</span>
                            <RiArrowRightLine className="text-sm" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
