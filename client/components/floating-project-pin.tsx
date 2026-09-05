"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  RiMapPin2Line,
  RiCloseLine,
  RiArrowRightLine,
  RiUserLine,
  RiBuildingLine,
  RiCalendarLine,
  RiArrowDownSLine,
  RiArrowUpSLine,
} from "react-icons/ri";

interface FloatingProjectPinProps {
  title: string;
  location: string;
  clientName?: string | null;
  category?: string | null;
  completionDate?: string | null;
  status?: string | null;
  scrollThreshold?: number;
  language?: string;
  sidePosition?: "right" | "left";
}

export default function FloatingProjectPin({
  title,
  location,
  clientName,
  category,
  completionDate,
  status = "Completed",
  scrollThreshold = 220,
  language = "en",
  sidePosition = "left",
}: FloatingProjectPinProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > scrollThreshold) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
        setIsExpanded(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [scrollThreshold]);

  if (!isVisible) return null;

  return (
    <>
      {/* =========================================================================
          1. MOBILE VIEW: Minimal Pinned Top Pill
          ========================================================================= */}
      <div
        aria-label="Pinned Project Location Mobile"
        className="fixed top-[74px] inset-x-3 sm:inset-x-6 max-w-md mx-auto z-40 md:hidden animate-in fade-in slide-in-from-top-3 duration-200 pointer-events-auto"
      >
        <div className="bg-card/95 text-card-foreground backdrop-blur-md border border-border/80 rounded-xl shadow-lg p-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-2 min-w-0 text-left cursor-pointer flex-1"
              aria-label="Toggle details"
            >
              <div className="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-600 shrink-0">
                <RiMapPin2Line className="text-sm" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-heading truncate leading-tight">
                  {location}
                </p>
                <p className="text-[10px] text-muted-foreground font-mono truncate leading-tight mt-0.5">
                  {category || status}
                </p>
              </div>
              <div className="text-muted-foreground p-1">
                {isExpanded ? <RiArrowUpSLine className="text-base" /> : <RiArrowDownSLine className="text-base" />}
              </div>
            </button>

            <Link
              href="/contact"
              className="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-opacity"
            >
              <span>{language === "en" ? "Consult" : "পরামর্শ"}</span>
              <RiArrowRightLine className="text-xs" />
            </Link>
          </div>

          {/* Collapsible Mobile Drawer */}
          {isExpanded && (
            <div className="pt-2.5 mt-2 border-t border-border/60 space-y-2 text-[11px] animate-in slide-in-from-top-2 duration-150">
              <h4 className="font-heading font-bold text-xs text-heading truncate">
                {title}
              </h4>

              <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                {clientName && (
                  <div className="bg-muted/40 p-2 rounded-lg border border-border/60">
                    <span className="text-[9px] font-mono text-muted-foreground uppercase block">Client</span>
                    <span className="font-semibold text-heading truncate block">{clientName}</span>
                  </div>
                )}
                {category && (
                  <div className="bg-muted/40 p-2 rounded-lg border border-border/60">
                    <span className="text-[9px] font-mono text-muted-foreground uppercase block">Practice</span>
                    <span className="font-semibold text-heading truncate block">{category}</span>
                  </div>
                )}
                {completionDate && (
                  <div className="bg-muted/40 p-2 rounded-lg border border-border/60 col-span-2">
                    <span className="text-[9px] font-mono text-muted-foreground uppercase block">Completion</span>
                    <span className="font-semibold text-heading">{completionDate}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          2. DESKTOP VIEW: Clean Pinned Left Dock
          ========================================================================= */}
      <aside
        aria-label="Pinned Project Location Desktop"
        className={`hidden md:flex fixed bottom-8 z-40 flex-col animate-in fade-in slide-in-from-bottom-4 duration-200 pointer-events-auto ${
          sidePosition === "right" ? "right-8 items-end" : "left-8 items-start"
        }`}
      >
        {/* Expanded Drawer Card */}
        {isExpanded && (
          <div
            className="mb-2.5 w-[300px] rounded-2xl bg-card text-card-foreground border border-border/80 p-4 shadow-xl space-y-3 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2">
              <div className="min-w-0">
                <span className="text-[10px] font-mono font-bold text-primary uppercase tracking-wider block">
                  {category || status}
                </span>
                <h3 className="font-heading font-bold text-xs text-heading truncate">
                  {title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                aria-label="Close"
              >
                <RiCloseLine className="text-base" />
              </button>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div className="flex items-center gap-1.5 text-rose-600 font-semibold bg-rose-500/10 px-2.5 py-1 rounded-lg border border-rose-500/20">
                <RiMapPin2Line className="text-xs shrink-0 text-rose-500" />
                <span className="truncate">{location}</span>
              </div>

              {clientName && (
                <div className="flex items-center justify-between text-muted-foreground pt-1">
                  <span className="flex items-center gap-1 text-[10px] font-mono uppercase text-muted-foreground">
                    <RiUserLine className="text-primary text-xs" /> Client
                  </span>
                  <span className="font-semibold text-heading truncate max-w-[150px]">{clientName}</span>
                </div>
              )}

              {category && (
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1 text-[10px] font-mono uppercase text-muted-foreground">
                    <RiBuildingLine className="text-primary text-xs" /> Practice
                  </span>
                  <span className="font-semibold text-heading">{category}</span>
                </div>
              )}

              {completionDate && (
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="flex items-center gap-1 text-[10px] font-mono uppercase text-muted-foreground">
                    <RiCalendarLine className="text-primary text-xs" /> Completion
                  </span>
                  <span className="font-semibold text-heading">{completionDate}</span>
                </div>
              )}
            </div>

            <div className="pt-1">
              <Link
                href="/contact"
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-primary text-primary-foreground text-[11px] font-heading font-bold uppercase tracking-wider hover:opacity-95 shadow-xs transition-opacity cursor-pointer text-center"
              >
                <span>{language === "en" ? "Consult on This Project" : "পরামর্শ নিন"}</span>
                <RiArrowRightLine className="text-xs" />
              </Link>
            </div>
          </div>
        )}

        {/* Minimal Pill Button */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className={`flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-card text-card-foreground shadow-md hover:shadow-lg border border-border/80 hover:border-border transition-all cursor-pointer ${
            isExpanded ? "ring-2 ring-primary/40 border-primary" : ""
          }`}
          title={`${location} — Click for facts`}
        >
          <div className="w-6 h-6 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-600 shrink-0">
            <RiMapPin2Line className="text-xs" />
          </div>

          <div className="text-left pr-1 max-w-[160px]">
            <p className="text-xs font-bold text-heading tracking-tight truncate leading-tight">
              {location}
            </p>
            <p className="text-[10px] text-muted-foreground font-mono truncate leading-tight">
              {category || status}
            </p>
          </div>

          <div className="text-muted-foreground text-xs ml-0.5">
            {isExpanded ? <RiCloseLine /> : <RiArrowUpSLine />}
          </div>
        </button>
      </aside>
    </>
  );
}
