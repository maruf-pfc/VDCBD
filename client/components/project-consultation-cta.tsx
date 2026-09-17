"use client";

import Link from "next/link";
import Image from "next/image";
import {
  RiArrowRightUpLine,
  RiArrowRightLine,
  RiMailLine,
  RiChat1Line,
  RiTimeLine,
  RiShieldCheckLine,
  RiBuilding4Line,
  RiPlayFill,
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
  type = "project",
  language = "en",
}: ProjectConsultationCtaProps) {
  const isEn = language === "en";

  return (
    <section aria-label="Project Consultation Call to Action" className="w-full my-4">
      {/* ── Outer Enclosing Card with border & rounded corners ── */}
      <div className="relative w-full rounded-[28px] sm:rounded-[36px] lg:rounded-[42px] bg-white border border-[#E1EEF2] shadow-[0_16px_48px_rgba(0,0,0,0.04)] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center min-h-[500px]">
          
          {/* ── Left Column: Content & Call to Action ──────────── */}
          <div className="lg:col-span-6 xl:col-span-7 p-6 sm:p-10 lg:p-12 xl:p-14 space-y-6 sm:space-y-7 z-10">
            
            {/* Top Pill Badge */}
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E5F7F5] text-[#0089A7] text-[11px] font-bold font-mono tracking-wider uppercase">
              <RiArrowRightUpLine className="text-sm font-bold" />
              <span>{isEn ? "LET'S BUILD TOGETHER" : "একসাথে গড়ি ভবিষ্যৎ"}</span>
            </div>

            {/* Main Headline */}
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-bold font-heading text-[#0F293E] tracking-tight leading-[1.15] text-balance">
              {isEn ? (
                <>
                  Turn Your Vision Into <br />
                  <span className="text-[#0089A7]">Exceptional Spaces</span>
                </>
              ) : (
                <>
                  আপনার স্বপ্নকে রূপ দিন <br />
                  <span className="text-[#0089A7]">অসাধারণ বাস্তবে</span>
                </>
              )}
            </h2>

            {/* Subtitle */}
            <p className="text-[#5A6E82] text-sm sm:text-[15px] leading-relaxed max-w-xl font-sans font-normal">
              {isEn
                ? "Discuss your architectural, interior, or structural project with our experts. We're here to understand your needs and deliver precise, practical solutions."
                : "আমাদের বিশেষজ্ঞদের সাথে আপনার আর্কিটেকচারাল, ইন্টেরিয়র বা স্ট্রাকচারাল প্রজেক্ট নিয়ে আলোচনা করুন। আমরা আপনার প্রয়োজন বুঝে সঠিক সমাধান দিতে প্রস্তুত।"}
            </p>

            {/* 3 Features with Dividers */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-5 pt-1">
              {/* Feature 1 */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="w-10 h-10 rounded-xl bg-[#E6F7FA] text-[#0089A7] flex items-center justify-center shrink-0 shadow-xs">
                  <RiChat1Line className="text-lg" />
                </div>
                <span className="text-xs font-bold text-[#1E293B] leading-tight whitespace-pre-line">
                  {isEn ? "Free\nConsultation" : "ফ্রি\nপরামর্শ"}
                </span>
              </div>

              {/* Divider */}
              <div className="hidden sm:block h-8 w-[1px] bg-[#E2E8F0] shrink-0" />

              {/* Feature 2 */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="w-10 h-10 rounded-xl bg-[#E6F7FA] text-[#0089A7] flex items-center justify-center shrink-0 shadow-xs">
                  <RiTimeLine className="text-lg" />
                </div>
                <span className="text-xs font-bold text-[#1E293B] leading-tight whitespace-pre-line">
                  {isEn ? "Quick\nResponse" : "দ্রুত\nসাড়া"}
                </span>
              </div>

              {/* Divider */}
              <div className="hidden sm:block h-8 w-[1px] bg-[#E2E8F0] shrink-0" />

              {/* Feature 3 */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="w-10 h-10 rounded-xl bg-[#E6F7FA] text-[#0089A7] flex items-center justify-center shrink-0 shadow-xs">
                  <RiShieldCheckLine className="text-lg" />
                </div>
                <span className="text-xs font-bold text-[#1E293B] leading-tight whitespace-pre-line">
                  {isEn ? "Professional\n& Confidential" : "পেশাদারী ও\nগোপনীয়"}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
              <Link
                href={`/contact?subject=${encodeURIComponent(`Consultation for ${projectTitle}`)}`}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#00677F] hover:bg-[#005569] text-white font-bold text-sm shadow-md shadow-[#00677F]/20 hover:shadow-lg transition-all active:scale-[0.99] cursor-pointer"
              >
                <span>{isEn ? "Book a Project Consultation" : "কনসাল্টেশন বুক করুন"}</span>
                <RiArrowRightLine className="text-base" />
              </Link>

              <Link
                href="/contact"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-white border border-[#DCE4EC] hover:bg-slate-50 text-[#0F293E] font-bold text-sm shadow-xs transition-all active:scale-[0.99] cursor-pointer"
              >
                <RiMailLine className="text-[#00677F] text-base" />
                <span>{isEn ? "Contact Us" : "যোগাযোগ করুন"}</span>
              </Link>
            </div>

            {/* Avatars & Social Proof */}
            <div className="flex items-center gap-3 pt-2">
              <div className="flex -space-x-2 shrink-0">
                <div className="relative w-8 h-8 rounded-full border-2 border-white overflow-hidden shadow-xs">
                  <Image
                    src="/partners/Md. Maruf Sarker.png"
                    alt="Satisfied Client"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="relative w-8 h-8 rounded-full border-2 border-white overflow-hidden shadow-xs">
                  <Image
                    src="/partners/Engr. Zahidul Islam.png"
                    alt="Satisfied Client"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="relative w-8 h-8 rounded-full border-2 border-white overflow-hidden shadow-xs">
                  <Image
                    src="/partners/Mahmodul Hoque Misho.jpg"
                    alt="Satisfied Client"
                    fill
                    className="object-cover"
                  />
                </div>
              </div>
              <span className="text-xs text-[#5A6E82] font-medium leading-tight">
                {isEn
                  ? "Join 500+ satisfied clients across Bangladesh"
                  : "বাংলাদেশের ৫০০+ সন্তুষ্ট ক্লায়েন্টের সাথে যুক্ত হোন"}
              </span>
            </div>
          </div>

          {/* ── Right Column: Living Room Visual with Curve & Non-Clipping Badges ── */}
          <div className="lg:col-span-6 xl:col-span-5 relative w-full h-[360px] sm:h-[440px] lg:h-[520px] p-4 sm:p-6 lg:p-0">
            
            {/* On Desktop: Full-bleed right column with SVG organic curve */}
            <div className="hidden lg:block absolute inset-0 w-full h-full">
              <svg
                className="w-full h-full block"
                viewBox="0 0 650 520"
                preserveAspectRatio="none"
              >
                <defs>
                  {/* Organic S-curve clipping path matching the design with safe positive coordinates */}
                  <clipPath id="cta-wave-mask-v3">
                    <path d="M 180 0 C 130 30, 85 85, 90 175 C 95 240, 140 275, 130 330 C 115 385, 75 425, 80 470 C 85 495, 120 520, 175 520 L 650 520 L 650 0 Z" />
                  </clipPath>
                </defs>

                {/* 1. Outer Pale Cyan Background Curve - Safe positive buffer (min x = 30) */}
                <path
                  d="M 130 0 C 80 30, 35 90, 40 180 C 45 245, 95 285, 85 340 C 70 395, 30 435, 35 480 C 40 505, 80 520, 135 520 L 650 520 L 650 0 Z"
                  fill="#E8F6F8"
                />

                {/* 2. Outer Contour Accent Stroke at the bottom curve */}
                <path
                  d="M 85 340 C 70 395, 30 435, 35 480 C 40 505, 80 520, 135 520"
                  fill="none"
                  stroke="#CCEBF1"
                  strokeWidth="4"
                  strokeLinecap="round"
                />

                {/* 3. White Boundary Layer giving the cushion */}
                <path
                  d="M 170 0 C 120 30, 75 85, 80 175 C 85 240, 130 275, 120 330 C 105 385, 65 425, 70 470 C 75 495, 110 520, 165 520 L 650 520 L 650 0 Z"
                  fill="#FFFFFF"
                />

                {/* 4. Luxury Living Room Photo */}
                <image
                  href="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1400&auto=format&fit=crop"
                  width="650"
                  height="520"
                  preserveAspectRatio="xMidYMid slice"
                  clipPath="url(#cta-wave-mask-v3)"
                />
              </svg>
            </div>

            {/* On Mobile & Tablet: Clean responsive card with rounded image */}
            <div className="lg:hidden relative w-full h-full rounded-2xl sm:rounded-3xl overflow-hidden border-4 border-white shadow-xl">
              <Image
                src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1400&auto=format&fit=crop"
                alt="Luxury Interior Living Room"
                fill
                className="object-cover"
              />
            </div>

            {/* ── Floating Badge 1: 500+ Projects Completed (Top Left - safe from clipping) ── */}
            <div className="absolute top-8 sm:top-10 left-6 sm:left-10 lg:left-6 bg-white px-4 sm:px-5 py-3 rounded-2xl shadow-[0_12px_36px_rgba(0,0,0,0.12)] border border-slate-100 flex items-center gap-3 z-30 scale-90 sm:scale-100 origin-top-left">
              <div className="w-10 h-10 rounded-xl bg-[#E6F7FA] text-[#0089A7] flex items-center justify-center shrink-0 shadow-xs">
                <RiBuilding4Line className="text-xl" />
              </div>
              <div>
                <h5 className="font-bold font-mono tabular-nums text-lg sm:text-xl text-[#0F293E] leading-none mb-1">500+</h5>
                <p className="text-[10px] sm:text-[11px] font-semibold text-[#5A6E82] leading-tight">
                  {isEn ? (
                    <>Projects Completed<br />Across Bangladesh</>
                  ) : (
                    <>সফল প্রজেক্ট সম্পন্ন<br />বাংলাদেশ জুড়ে</>
                  )}
                </p>
              </div>
            </div>

            {/* ── Floating Badge 2: See Our Work (Bottom Right - safe from clipping) ── */}
            <Link
              href="/projects"
              className="absolute bottom-6 sm:bottom-8 right-6 sm:right-8 lg:right-8 bg-white px-4 sm:px-5 py-3 rounded-2xl shadow-[0_12px_36px_rgba(0,0,0,0.12)] border border-slate-100 flex items-center gap-3 z-30 hover:scale-[1.02] transition-all cursor-pointer group scale-90 sm:scale-100 origin-bottom-right"
            >
              <div className="w-9 h-9 rounded-full bg-[#E6F7FA] text-[#0089A7] flex items-center justify-center shrink-0 shadow-xs group-hover:bg-[#0089A7] group-hover:text-white transition-colors">
                <RiPlayFill className="text-sm translate-x-0.5" />
              </div>
              <div>
                <h5 className="font-bold text-xs sm:text-sm text-[#0F293E] leading-none mb-1 group-hover:text-[#0089A7] transition-colors">
                  {isEn ? "See Our Work" : "আমাদের কাজ দেখুন"}
                </h5>
                <p className="text-[10px] text-[#5A6E82] font-medium leading-none">
                  {isEn ? "Explore real project stories" : "প্রজেক্টের বাস্তব গল্পগুলো জানুন"}
                </p>
              </div>
              <RiArrowRightLine className="text-slate-400 text-base ml-1 group-hover:translate-x-1 group-hover:text-[#0089A7] transition-all" />
            </Link>

          </div>
        </div>
      </div>
    </section>
  );
}
