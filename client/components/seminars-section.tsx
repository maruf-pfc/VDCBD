"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "@/hooks/useTranslation";
import { seminarService } from "@/services/seminar.service";
import type { SeminarResponseDto } from "@/types";
import {
  RiCalendarEventLine,
  RiTimeLine,
  RiMapPinLine,
  RiArrowRightLine,
  RiCompass3Line,
} from "react-icons/ri";

export function SeminarsSection() {
  const { language } = useTranslation();

  const { data } = useQuery({
    queryKey: ["seminars"],
    queryFn: () => seminarService.getAll(true),
  });

  const seminars: SeminarResponseDto[] = data?.data ?? [];

  if (!seminars || seminars.length === 0) {
    return null;
  }

  // Show only upcoming seminars on homepage
  const upcomingSeminars = seminars.filter(
    (item) => item.status === "Upcoming" || (!item.status && item.isActive)
  );

  const displaySeminars = upcomingSeminars.length > 0 ? upcomingSeminars.slice(0, 5) : seminars.slice(0, 5);

  return (
    <section className="section section-surface-2 py-16 border-b border-border relative overflow-hidden">
      <div className="section-inner space-y-10">
        {/* Section Header */}
        <div className="text-center space-y-3 max-w-xl mx-auto">
          <div className="flex items-center justify-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
            <span className="text-xs font-mono font-bold text-primary uppercase tracking-widest">
              {language === "en" ? "Live Sessions & Webinars" : "লাইভ সেশন এবং সেমিনার"}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-heading font-bold text-heading tracking-tight leading-tight text-balance">
            {language === "en" ? (
              <>
                Free/Paid Seminars{" "}
                <span className="text-primary relative inline-block">
                  Schedule
                  <span className="absolute bottom-0 left-0 right-0 h-1 bg-primary/80 rounded-full" />
                </span>
              </>
            ) : (
              <>
                ফ্রি/পেইড সেমিনারের{" "}
                <span className="text-primary relative inline-block">
                  সময়সূচী
                  <span className="absolute -bottom-1 left-0 right-0 h-1 bg-primary rounded-full" />
                </span>
              </>
            )}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground font-sans text-pretty">
            {language === "en"
              ? "Join our expert-led online seminars to boost your engineering and design expertise."
              : "আমাদের বিশেষজ্ঞ-পরিচালিত অনলাইন সেমিনারে অংশ নিয়ে আপনার ইঞ্জিনিয়ারিং দক্ষতা বৃদ্ধি করুন।"}
          </p>
        </div>

        {/* Seminar Cards Container */}
        <div className="space-y-4 max-w-5xl mx-auto">
          {displaySeminars.map((item) => {
            const dateStr = language === "bn" && item.dateTextBn ? item.dateTextBn : item.dateText;
            const timeStr = language === "bn" && item.timeTextBn ? item.timeTextBn : item.timeText;
            const titleStr = language === "bn" && item.titleBn ? item.titleBn : item.title;
            const locationStr = language === "bn" && item.locationBn ? item.locationBn : item.location;
            const statusStr = language === "bn" && item.statusTextBn ? item.statusTextBn : (item.statusText || "Registration Open 🎉");

            return (
              <div
                key={item.id}
                className="group relative bg-card border border-border/80 rounded-2xl p-4 sm:p-5 shadow-sm hover:shadow-md hover:border-primary/40 transition-all duration-300 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                {/* Left side: Cover photo / Date box + Info */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1">
                  {/* Seminar Cover Photo thumbnail */}
                  {item.imageUrl ? (
                    <Link
                      href={`/seminars/${item.id}`}
                      className="w-full sm:w-28 h-20 rounded-xl overflow-hidden shrink-0 border border-border/70 relative bg-muted group-hover:opacity-95 transition-opacity"
                    >
                      <img
                        src={item.imageUrl}
                        alt={titleStr}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </Link>
                  ) : (
                    <div className="bg-primary/10 border border-primary/20 rounded-xl px-4 py-3 text-center shrink-0 min-w-[130px]">
                      <p className="font-heading font-bold text-sm sm:text-base text-primary font-mono tabular-nums">
                        {dateStr}
                      </p>
                      <div className="flex items-center justify-center gap-1 text-xs font-medium text-primary/90 mt-1 font-mono tabular-nums">
                        <RiTimeLine className="text-xs" />
                        <span>{timeStr}</span>
                      </div>
                    </div>
                  )}

                  {/* Title + Location + Badges */}
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    {!item.imageUrl && (
                      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                        <RiCalendarEventLine className="text-lg" />
                      </div>
                    )}

                    <div className="space-y-1.5 min-w-0">
                      <Link
                        href={`/seminars/${item.id}`}
                        className="block font-heading font-bold text-base sm:text-lg text-heading group-hover:text-primary transition-colors leading-snug line-clamp-2"
                      >
                        {titleStr}
                      </Link>

                      {item.imageUrl && (
                        <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
                          <span className="font-semibold text-primary">{dateStr}</span>
                          <span>•</span>
                          <span>{timeStr}</span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm text-muted-foreground font-sans">
                        <span className="flex items-center gap-1 font-semibold text-primary">
                          <RiMapPinLine className="text-xs" />
                          {locationStr}
                        </span>

                        {item.seminarType && (
                          <span className="px-2 py-0.5 rounded-md bg-secondary/15 text-secondary dark:text-sky-300 font-mono text-[11px] font-bold">
                            {item.seminarType}
                          </span>
                        )}

                        {item.isFree ? (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-700 text-white dark:bg-emerald-900 dark:text-emerald-100 font-mono font-bold text-[11px] uppercase tracking-wider">
                            {language === "bn" ? "ফ্রি সেমিনার" : "FREE SEMINAR"}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-amber-700 text-white dark:bg-amber-900 dark:text-amber-100 font-mono font-bold text-[11px] uppercase tracking-wider">
                            {language === "bn" ? "পেইড সেমিনার" : "PAID SEMINAR"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right side: Status Box + Action Buttons */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border/60">
                  {/* Status / Countdown Box */}
                  <div className="bg-muted/50 border border-border/80 rounded-xl px-4 py-2.5 text-center flex flex-col items-center justify-center min-w-[150px]">
                    <span className="text-xs font-medium text-muted-foreground">
                      {language === "bn" ? "অবস্থা" : "Status"}
                    </span>
                    <span className="mt-1 px-2.5 py-0.5 rounded-full bg-heading text-background text-xs font-bold tracking-wide shadow-xs flex items-center gap-1.5">
                      <span>{statusStr}</span>
                    </span>
                  </div>

                  {/* Actions: View Details / Join */}
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/seminars/${item.id}`}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-border/80 hover:border-primary text-heading hover:text-primary text-xs sm:text-sm font-heading font-bold shadow-2xs hover:bg-muted/50 transition-all shrink-0"
                    >
                      <span>{language === "bn" ? "বিস্তারিত" : "Details"}</span>
                    </Link>

                    <a
                      href={item.formUrl || `/seminars/${item.id}`}
                      target={item.formUrl ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-heading font-bold shadow-md hover:shadow-lg transition-all hover:scale-102 active:scale-98 cursor-pointer shrink-0"
                    >
                      <span>{language === "bn" ? "যোগ দিন" : "Join Now"}</span>
                      <RiArrowRightLine className="text-base" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Show All Seminars Button */}
        <div className="text-center pt-4">
          <Link
            href="/seminars"
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-card border-2 border-primary/30 hover:border-primary text-heading hover:text-primary font-heading font-bold text-sm sm:text-base shadow-sm hover:shadow-md transition-all group"
          >
            <RiCompass3Line className="text-lg text-primary" />
            <span>{language === "bn" ? "সকল সেমিনার দেখুন" : "Show All Seminars"}</span>
            <RiArrowRightLine className="text-base transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
