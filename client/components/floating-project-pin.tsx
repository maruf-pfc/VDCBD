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
          1. MOBILE VIEW: Pure White Card with Brand Accents
          ========================================================================= */}
      <div
        aria-label="Pinned Project Location Mobile"
        className="fixed top-[74px] inset-x-3 sm:inset-x-6 max-w-md mx-auto z-40 md:hidden animate-in fade-in slide-in-from-top-3 duration-200 pointer-events-auto"
      >
        <div className="bg-white text-slate-900 border border-slate-200/90 rounded-2xl shadow-xl p-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer flex-1"
              aria-label="Toggle details"
            >
              <div className="w-7 h-7 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 shadow-xs">
                <RiMapPin2Line className="text-sm" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 truncate leading-tight">
                  {location}
                </p>
                <p className="text-[10px] text-slate-500 font-mono truncate leading-tight mt-0.5">
                  {category || status}
                </p>
              </div>
              <div className="text-slate-400 p-1">
                {isExpanded ? <RiArrowUpSLine className="text-base" /> : <RiArrowDownSLine className="text-base" />}
              </div>
            </button>

            <Link
              href="/contact"
              className="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-white text-[11px] font-heading font-bold uppercase tracking-wider hover:bg-primary/90 shadow-xs transition-all"
            >
              <span>{language === "en" ? "Consult" : "পরামর্শ"}</span>
              <RiArrowRightLine className="text-xs" />
            </Link>
          </div>

          {/* Collapsible Mobile Drawer */}
          {isExpanded && (
            <div className="pt-3 mt-3 border-t border-slate-100 space-y-2.5 text-[11px] animate-in slide-in-from-top-2 duration-150">
              <h4 className="font-heading font-bold text-xs text-slate-900 truncate">
                {title}
              </h4>

              <div className="grid grid-cols-2 gap-2 text-slate-800">
                {clientName && (
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-200/70">
                    <span className="text-[9px] font-mono text-slate-400 uppercase block font-medium">Client</span>
                    <span className="font-semibold text-slate-900 truncate block">{clientName}</span>
                  </div>
                )}
                {category && (
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-200/70">
                    <span className="text-[9px] font-mono text-slate-400 uppercase block font-medium">Category</span>
                    <span className="font-semibold text-slate-900 truncate block">{category}</span>
                  </div>
                )}
                {completionDate && (
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-200/70 col-span-2">
                    <span className="text-[9px] font-mono text-slate-400 uppercase block font-medium">Completion</span>
                    <span className="font-semibold text-slate-900">{completionDate}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          2. DESKTOP VIEW: Brand Themed Floating Pill & Pure White Opening Modal
          ========================================================================= */}
      <aside
        aria-label="Pinned Project Location Desktop"
        className={`hidden md:flex fixed bottom-8 z-40 flex-col animate-in fade-in slide-in-from-bottom-4 duration-200 pointer-events-auto ${
          sidePosition === "right" ? "right-8 items-end" : "left-8 items-start"
        }`}
      >
        {/* Expanded Drawer Card (Explicit Pure White Background) */}
        {isExpanded && (
          <div
            className="mb-3 w-[330px] rounded-2xl bg-white text-slate-900 border border-slate-200/90 p-4.5 shadow-2xl space-y-3.5 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-mono font-bold text-primary uppercase tracking-wider mb-1">
                  {category || status}
                </span>
                <h3 className="font-heading font-bold text-sm text-slate-900 truncate">
                  {title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <RiCloseLine className="text-base" />
              </button>
            </div>

            <div className="space-y-2 text-[11px]">
              <div className="flex items-center gap-2 text-slate-800 font-semibold bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/80">
                <RiMapPin2Line className="text-sm shrink-0 text-primary" />
                <span className="truncate">{location}</span>
              </div>

              {clientName && (
                <div className="flex items-center justify-between px-1 text-slate-600">
                  <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-slate-400">
                    <RiUserLine className="text-primary text-xs" /> Client
                  </span>
                  <span className="font-semibold text-slate-900 truncate max-w-[170px]">{clientName}</span>
                </div>
              )}

              {category && (
                <div className="flex items-center justify-between px-1 text-slate-600">
                  <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-slate-400">
                    <RiBuildingLine className="text-primary text-xs" /> Category
                  </span>
                  <span className="font-semibold text-slate-900">{category}</span>
                </div>
              )}

              {completionDate && (
                <div className="flex items-center justify-between px-1 text-slate-600">
                  <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-slate-400">
                    <RiCalendarLine className="text-primary text-xs" /> Completion
                  </span>
                  <span className="font-semibold text-slate-900">{completionDate}</span>
                </div>
              )}
            </div>

            <div className="pt-1">
              <Link
                href="/contact"
                className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-[11px] font-heading font-bold uppercase tracking-wider shadow-md hover:shadow-lg transition-all cursor-pointer text-center"
              >
                <span>{language === "en" ? "Consult on This Project" : "পরামর্শ নিন"}</span>
                <RiArrowRightLine className="text-xs" />
              </Link>
            </div>
          </div>
        )}

        {/* Minimal Pill Button (Brand Primary Background, Crisp White Text) */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className={`group flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-primary hover:bg-primary/90 text-white shadow-lg hover:shadow-xl border border-primary/30 transition-all cursor-pointer ${
            isExpanded ? "ring-2 ring-primary/40" : ""
          }`}
          title={`${location} — Click for facts`}
        >
          <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-white shrink-0 shadow-xs group-hover:scale-105 transition-transform">
            <RiMapPin2Line className="text-xs" />
          </div>

          <div className="text-left pr-1 max-w-[160px]">
            <p className="text-xs font-bold text-white tracking-tight truncate leading-tight">
              {location}
            </p>
            <p className="text-[10px] text-white/80 font-mono truncate leading-tight">
              {category || status}
            </p>
          </div>

          <div className="text-white/85 text-xs ml-0.5 transition-colors">
            {isExpanded ? <RiCloseLine /> : <RiArrowUpSLine />}
          </div>
        </button>
      </aside>
    </>
  );
}
