"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "@/hooks/useTranslation";
import { seminarService } from "@/services/seminar.service";
import type { SeminarResponseDto } from "@/types";
import {
  RiCalendarEventLine,
  RiTimeLine,
  RiMapPinLine,
  RiArrowRightLine,
} from "react-icons/ri";

export function SeminarsSection() {
  const { language } = useTranslation();

  const { data } = useQuery({
    queryKey: ["seminars"],
    queryFn: () => seminarService.getAll(true),
  });

  const seminars: SeminarResponseDto[] = data?.data ?? [];

  // Fallback initial list if API has no records yet
  const displaySeminars = seminars.length > 0 ? seminars : [
    {
      id: "1",
      title: "RCC Building Structural Analysis Design & Detailing Mastercourse",
      titleBn: "আরসিসি বিল্ডিং স্ট্রাকচারাল এনালাইসিস ডিজাইন এবং ডিটেইলিং মাস্টারকোর্স",
      dateText: "10 July 2026",
      dateTextBn: "১০ জুলাই ২০২৬",
      timeText: "9:00 PM",
      timeTextBn: "৯:০০ PM",
      location: "ONLINE",
      locationBn: "অনলাইন",
      isFree: true,
      formUrl: "https://docs.google.com/forms",
      statusText: "Seminar time is coming soon 🎉",
      statusTextBn: "Seminar time is coming soon 🎉",
      isActive: true,
      displayOrder: 1,
      createdAt: "",
    },
    {
      id: "2",
      title: "Professional AutoCAD Mastercourse (Civil & Arch)",
      titleBn: "প্রফেশনাল অটোক্যাড মাস্টারকোর্স (সিভিল ও আর্কিটেকচারাল)",
      dateText: "10 July 2026",
      dateTextBn: "১০ জুলাই ২০২৬",
      timeText: "8:00 PM",
      timeTextBn: "৮:০০ PM",
      location: "ONLINE",
      locationBn: "অনলাইন",
      isFree: true,
      formUrl: "https://docs.google.com/forms",
      statusText: "Seminar time is coming soon 🎉",
      statusTextBn: "Seminar time is coming soon 🎉",
      isActive: true,
      displayOrder: 2,
      createdAt: "",
    },
    {
      id: "3",
      title: "Professional Architectural BIM Modeling Mastercourse",
      titleBn: "প্রফেশনাল আর্কিটেকচারাল বিআইএম মডেলিং মাস্টারকোর্স",
      dateText: "13 July 2026",
      dateTextBn: "১৩ জুলাই ২০২৬",
      timeText: "9:00 PM",
      timeTextBn: "৯:০০ PM",
      location: "ONLINE",
      locationBn: "অনলাইন",
      isFree: true,
      formUrl: "https://docs.google.com/forms",
      statusText: "Seminar time is coming soon 🎉",
      statusTextBn: "Seminar time is coming soon 🎉",
      isActive: true,
      displayOrder: 3,
      createdAt: "",
    },
    {
      id: "4",
      title: "RCC Bridge Design Analysis Mastercourse",
      titleBn: "আরসিসি ব্রিজ ডিজাইন এনালাইসিস মাস্টারকোর্স",
      dateText: "14 July 2026",
      dateTextBn: "১৪ জুলাই ২০২৬",
      timeText: "8:00 PM",
      timeTextBn: "৮:০০ PM",
      location: "ONLINE",
      locationBn: "অনলাইন",
      isFree: true,
      formUrl: "https://docs.google.com/forms",
      statusText: "Seminar time is coming soon 🎉",
      statusTextBn: "Seminar time is coming soon 🎉",
      isActive: true,
      displayOrder: 4,
      createdAt: "",
    },
  ];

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
                Free/Paid Seminars <span className="text-primary relative inline-block">
                  Schedule
                  <span className="absolute bottom-0 left-0 right-0 h-1 bg-primary/80 rounded-full" />
                </span>
              </>
            ) : (
              <>
                ফ্রি/পেইড সেমিনারের <span className="text-primary relative inline-block">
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
            const statusStr = language === "bn" && item.statusTextBn ? item.statusTextBn : (item.statusText || "Seminar time is coming soon 🎉");

            return (
              <div
                key={item.id}
                className="group relative bg-card border border-border/80 rounded-2xl p-4 sm:p-5 shadow-sm hover:shadow-md hover:border-primary/40 transition-all duration-300 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                {/* Left side: Date box + Info */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1">
                  {/* Brand Primary Date Box */}
                  <div className="bg-primary/10 border border-primary/20 rounded-xl px-4 py-3 text-center shrink-0 min-w-[135px]">
                    <p className="font-heading font-bold text-sm sm:text-base text-primary font-mono tabular-nums">
                      {dateStr}
                    </p>
                    <div className="flex items-center justify-center gap-1 text-xs font-medium text-primary/90 mt-1 font-mono tabular-nums">
                      <RiTimeLine className="text-xs" />
                      <span>{timeStr}</span>
                    </div>
                  </div>

                  {/* Calendar Icon + Title + Location */}
                  <div className="flex items-start gap-3 flex-1">
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                      <RiCalendarEventLine className="text-lg" />
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-heading font-bold text-base sm:text-lg text-heading group-hover:text-primary transition-colors leading-snug">
                        {titleStr}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-muted-foreground font-sans">
                        <span className="flex items-center gap-1 font-semibold text-primary">
                          <RiMapPinLine className="text-xs" />
                          {locationStr}
                        </span>
                        {item.isFree ? (
                          <span className="px-2.5 py-1 rounded-md bg-emerald-700 text-white dark:bg-emerald-900 dark:text-emerald-100 font-mono font-bold text-xs uppercase tracking-wider border border-emerald-800 dark:border-emerald-700 shadow-2xs">
                            {language === "bn" ? "ফ্রি সেমিনার" : "FREE SEMINAR"}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-md bg-amber-700 text-white dark:bg-amber-900 dark:text-amber-100 font-mono font-bold text-xs uppercase tracking-wider border border-amber-800 dark:border-amber-700 shadow-2xs">
                            {language === "bn" ? "পেইড সেমিনার" : "PAID SEMINAR"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right side: Status Box + Join Button */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border/60">
                  {/* Status / Countdown Box */}
                  <div className="bg-muted/50 border border-border/80 rounded-xl px-4 py-2.5 text-center flex flex-col items-center justify-center min-w-[180px]">
                    <span className="text-xs font-medium text-muted-foreground">
                      {language === "bn" ? "শুরু হতে বাকি" : "Starts in"}
                    </span>
                    <span className="mt-1 px-3 py-1 rounded-full bg-heading text-background text-xs font-bold tracking-wide shadow-sm flex items-center gap-1.5">
                      <span>{statusStr}</span>
                    </span>
                  </div>

                  {/* Join Now Button (Primary Brand Color) */}
                  <a
                    href={item.formUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-heading font-bold shadow-md hover:shadow-lg transition-all hover:scale-102 active:scale-98 cursor-pointer shrink-0"
                  >
                    <span>{language === "bn" ? "যোগ দিন" : "Join Now"}</span>
                    <RiArrowRightLine className="text-base" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
