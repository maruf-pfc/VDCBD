"use client";

import Link from "next/link";
import {
  RiArrowRightLine,
  RiPhoneLine,
  RiMailLine,
  RiWhatsappLine,
  RiShieldCheckLine,
  RiBuilding2Line,
  RiCompass3Line,
  RiTimeLine,
  RiMapPin2Line,
  RiSparkling2Line,
} from "react-icons/ri";

interface ProjectConsultationCtaProps {
  projectTitle: string;
  category?: string | null;
  location?: string | null;
  type?: "project" | "interior";
  language?: string;
}

export default function ProjectConsultationCta({
  projectTitle,
  category,
  location,
  type = "project",
  language = "en",
}: ProjectConsultationCtaProps) {
  const isEn = language === "en";

  return (
    <section aria-label="Project Consultation Call to Action" className="w-full">
      <div className="relative rounded-3xl overflow-hidden bg-sidebar text-sidebar-foreground border border-sidebar-border shadow-2xl p-6 sm:p-10 lg:p-14">
        {/* Subtle Architectural Grid Pattern */}
        <div
          className="absolute inset-0 opacity-20 pointer-events-none bg-[radial-gradient(#ffffff20_1px,transparent_1px)] [background-size:24px_24px]"
          aria-hidden="true"
        />

        {/* Ambient Gradient Glows */}
        <div
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary/25 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-secondary/15 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        {/* Main Content Layout */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Heading & Value Proposition */}
          <div className="lg:col-span-7 space-y-6">
            {/* Top Pill Status */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-primary text-xs font-mono font-bold uppercase tracking-wider backdrop-blur-md">
              <RiSparkling2Line className="text-sm animate-pulse" />
              <span>
                {isEn
                  ? type === "interior"
                    ? "Turnkey Interior & Architecture"
                    : "Turnkey Design & Engineering"
                  : "টার্নকি ইঞ্জিনিয়ারিং ও আর্কিটেকচার"}
              </span>
            </div>

            {/* Headline */}
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-heading tracking-tight leading-[1.2] text-white">
              {isEn ? (
                <>
                  Ready to realize your next development with{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-amber-400 to-orange-400">
                    exceptional precision?
                  </span>
                </>
              ) : (
                <>
                  আপনার প্রজেক্টের জন্য{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-amber-400 to-orange-400">
                    সেরা আর্কিটেকচার ও ইঞ্জিনিয়ারিং
                  </span>{" "}
                  পরামর্শ নিন
                </>
              )}
            </h2>

            {/* Description */}
            <p className="text-zinc-300 text-xs sm:text-sm leading-relaxed max-w-xl font-sans">
              {isEn
                ? `Discuss your structural vetting, 3D architectural visualization, BNBC compliance, or interior fit-out. We apply the same engineering rigour seen in "${projectTitle}" to every project.`
                : `স্ট্রাকচারাল ডিজাইন, ৩ডি আর্কিটেকচারাল প্ল্যানিং, কিংবা ইন্টেরিয়র মেকওভার—"${projectTitle}" এর মতো প্রতিটি প্রজেক্টেই আমরা নিশ্চিত করি সর্বোচ্চ মান।`}
            </p>

            {/* Quality & Trust Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2 text-zinc-300 text-xs">
                <div className="w-6 h-6 rounded-md bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                  <RiShieldCheckLine className="text-emerald-400 text-sm" />
                </div>
                <span className="font-mono text-[11px] leading-tight">
                  {isEn ? "BNBC Code Compliant" : "BNBC কোড অনুবর্তী"}
                </span>
              </div>

              <div className="flex items-center gap-2 text-zinc-300 text-xs">
                <div className="w-6 h-6 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                  <RiCompass3Line className="text-primary text-sm" />
                </div>
                <span className="font-mono text-[11px] leading-tight">
                  {isEn ? "BIM & 3D Modeling" : "BIM ও ৩ডি প্ল্যানিং"}
                </span>
              </div>

              <div className="flex items-center gap-2 text-zinc-300 text-xs col-span-2 sm:col-span-1">
                <div className="w-6 h-6 rounded-md bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                  <RiTimeLine className="text-blue-400 text-sm" />
                </div>
                <span className="font-mono text-[11px] leading-tight">
                  {isEn ? "24h Response Time" : "দ্রুত পরামর্শ সহায়তা"}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Consultation Action Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 sm:p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div>
                  <h3 className="font-heading font-bold text-sm text-white">
                    {isEn ? "Direct Engineering Desk" : "সরাসরি যোগাযোগ"}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    {isEn ? "Free initial drawing & scope review" : "প্রাথমিক ড্রয়িং ও বাজেট পর্যালোচনা"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{isEn ? "Online Now" : "সরাসরি উন্মুক্ত"}</span>
                </div>
              </div>

              {/* Main CTA Button */}
              <Link
                href={`/contact?subject=${encodeURIComponent(
                  `Consultation for ${projectTitle}`
                )}`}
                className="group w-full flex items-center justify-between px-5 py-3.5 rounded-xl bg-gradient-to-r from-primary via-primary/95 to-amber-500 text-primary-foreground font-heading font-bold text-xs uppercase tracking-wider hover:opacity-95 shadow-lg shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
              >
                <span>{isEn ? "Book Project Consultation" : "কনসাল্টেশন বুক করুন"}</span>
                <RiArrowRightLine className="text-base group-hover:translate-x-1 transition-transform" />
              </Link>

              {/* Quick Communication Channels Grid */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                {/* Phone Call */}
                <a
                  href="tel:+8801779481486"
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors text-zinc-200 hover:text-white group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform text-primary">
                    <RiPhoneLine className="text-sm" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono text-zinc-400 block uppercase leading-none">
                      {isEn ? "Hotline" : "হটলাইন"}
                    </span>
                    <span className="text-xs font-bold truncate block mt-1">
                      +88 01779481486
                    </span>
                  </div>
                </a>

                {/* WhatsApp Chat */}
                <a
                  href="https://wa.me/8801779481486"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/5 hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-500/30 transition-colors text-zinc-200 hover:text-white group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform text-emerald-400">
                    <RiWhatsappLine className="text-sm" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono text-zinc-400 block uppercase leading-none">
                      WhatsApp
                    </span>
                    <span className="text-xs font-bold truncate block mt-1 text-emerald-400">
                      {isEn ? "Instant Chat" : "মেসেজ দিন"}
                    </span>
                  </div>
                </a>
              </div>

              {/* Email & Office Footer */}
              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between text-[11px] text-zinc-400 font-mono gap-2">
                <a
                  href="mailto:victorydesign72@gmail.com"
                  className="flex items-center gap-1.5 hover:text-primary transition-colors cursor-pointer"
                >
                  <RiMailLine className="text-primary text-xs" />
                  <span>victorydesign72@gmail.com</span>
                </a>
                <div className="flex items-center gap-1 text-zinc-400">
                  <RiMapPin2Line className="text-rose-400 text-xs" />
                  <span>Dhaka &bull; Cumilla</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
