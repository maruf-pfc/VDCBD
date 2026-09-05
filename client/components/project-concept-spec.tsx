"use client";

import {
  RiRuler2Line,
  RiPaintBrushLine,
  RiLayoutMasonryLine,
  RiSparkling2Line,
  RiShieldCheckLine,
  RiBuildingLine,
} from "react-icons/ri";

interface ProjectConceptSpecProps {
  title?: string;
  description: string;
  type?: "interior" | "project";
  language?: string;
}

export default function ProjectConceptSpec({
  title,
  description,
  type = "interior",
  language = "en",
}: ProjectConceptSpecProps) {
  const isEn = language === "en";

  const specs =
    type === "interior"
      ? [
          {
            icon: RiRuler2Line,
            label: isEn ? "Area / Scale" : "আয়তন / স্কেল",
            value: "3,500 Sq Ft",
            sub: isEn ? "Full Floor Fit-out" : "সম্পূর্ণ ফ্লোর",
            color: "text-blue-600 bg-blue-500/10 border-blue-500/20",
          },
          {
            icon: RiPaintBrushLine,
            label: isEn ? "Design Style" : "ডিজাইন স্টাইল",
            value: "Scandinavian",
            sub: isEn ? "Minimalist & Warm" : "মিনিমালিস্ট",
            color: "text-amber-600 bg-amber-500/10 border-amber-500/20",
          },
          {
            icon: RiLayoutMasonryLine,
            label: isEn ? "Materiality" : "ম্যাটেরিয়াল ফিনিশ",
            value: "Italian Marble",
            sub: isEn ? "Custom Joinery" : "কাস্টম জয়নারি",
            color: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
          },
          {
            icon: RiSparkling2Line,
            label: isEn ? "Smart Features" : "স্মার্ট ফিচার",
            value: "Automated Blinds",
            sub: isEn ? "Ambient Lighting" : "অ্যাম্বিয়েন্ট লাইটিং",
            color: "text-purple-600 bg-purple-500/10 border-purple-500/20",
          },
        ]
      : [
          {
            icon: RiBuildingLine,
            label: isEn ? "Structure Type" : "স্ট্রাকচার টাইপ",
            value: "RCC Frame",
            sub: isEn ? "High-Strength" : "উচ্চ ক্ষমতাসম্পন্ন",
            color: "text-blue-600 bg-blue-500/10 border-blue-500/20",
          },
          {
            icon: RiShieldCheckLine,
            label: isEn ? "Compliance" : "কোড স্ট্যান্ডার্ড",
            value: "BNBC 2020",
            sub: isEn ? "Vetted & Certified" : "সার্টিফাইড",
            color: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20",
          },
          {
            icon: RiLayoutMasonryLine,
            label: isEn ? "Engineering BIM" : "বিআইএম মডেলিং",
            value: "Revit 3D BIM",
            sub: isEn ? "Clash Detection" : "ক্ল্যাশ ডিটেকশন",
            color: "text-purple-600 bg-purple-500/10 border-purple-500/20",
          },
          {
            icon: RiRuler2Line,
            label: isEn ? "Site Execution" : "সাইট এক্সিকিউশন",
            value: "Turnkey Works",
            sub: isEn ? "Full Supervision" : "সম্পূর্ণ তদারকি",
            color: "text-amber-600 bg-amber-500/10 border-amber-500/20",
          },
        ];

  return (
    <div className="rounded-2xl bg-card border border-border/80 p-6 sm:p-8 shadow-xs space-y-6">
      {/* Header with Title & Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/60">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-primary">
              {isEn
                ? type === "interior"
                  ? "Architectural Interior Narrative"
                  : "Engineering & Architectural Narrative"
                : "আর্কিটেকচারাল বিবরণ"}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold font-heading text-heading">
            {title ||
              (isEn
                ? type === "interior"
                  ? "Interior Concept & Space Planning"
                  : "Architectural Concept & Engineering Overview"
                : "ইন্টেরিয়র পরিকল্পনা ও স্পেস প্ল্যানিং")}
          </h2>
        </div>

        <span className="px-3 py-1 rounded-full bg-muted text-muted-foreground text-xs font-mono font-medium">
          {isEn ? "Specification Sheet" : "স্পেসিফিকেশন"}
        </span>
      </div>

      {/* Main Narrative Paragraph */}
      <div className="prose prose-zinc max-w-none">
        <p className="text-sm sm:text-base text-foreground/80 leading-relaxed font-sans font-normal">
          {description}
        </p>
      </div>

      {/* Specification Feature Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
        {specs.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className="p-3.5 sm:p-4 rounded-xl bg-background/60 border border-border/70 hover:border-primary/40 hover:shadow-xs transition-all space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center border ${item.color}`}
                >
                  <Icon className="text-base" />
                </div>
                <span className="text-[10px] font-mono text-muted-foreground uppercase font-medium">
                  {`0${idx + 1}`}
                </span>
              </div>

              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block">
                  {item.label}
                </span>
                <p className="text-sm font-bold text-heading truncate mt-0.5">
                  {item.value}
                </p>
                <span className="text-[10px] text-muted-foreground truncate block">
                  {item.sub}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
