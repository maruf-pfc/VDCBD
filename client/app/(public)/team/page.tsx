"use client";

import { useState } from "react";
import { useTranslation } from "@/hooks/useTranslation";
import Link from "next/link";
import {
  RiLinkedinBoxFill,
  RiMailLine,
  RiFlowChart,
  RiGroupLine,
  RiCodeSSlashLine,
  RiCalculatorLine,
  RiArrowRightLine,
  RiBuildingLine,
} from "react-icons/ri";

export interface TeamMember {
  id: string;
  name: string;
  nameBn: string;
  role: string;
  roleBn: string;
  department: "Executive Leadership" | "Engineering & Design" | "Software & Technology" | "Estimation & Surveying";
  departmentBn: "নির্বাহী নেতৃত্ব" | "ইঞ্জিনিয়ারিং ও ডিজাইন" | "সফটওয়্যার ও প্রযুক্তি" | "এস্টিমেশন ও সার্ভেয়িং";
  specialty: string;
  specialtyBn: string;
  image: string;
  linkedin?: string;
  email: string;
  level: "founder" | "director" | "engineer" | "surveyor";
}

const teamMembers: TeamMember[] = [
  {
    id: "zahidul",
    name: "Engr. Zahidul Islam",
    nameBn: "ইঞ্জি. জাহিদুল ইসলাম",
    role: "Founder & Project Director",
    roleBn: "প্রতিষ্ঠাতা ও প্রজেক্ট ডিরেক্টর",
    department: "Executive Leadership",
    departmentBn: "নির্বাহী নেতৃত্ব",
    specialty: "Project Management & Construction Direction",
    specialtyBn: "প্রজেক্ট ম্যানেজমেন্ট ও কনস্ট্রাকশন নির্দেশনা",
    image: "https://i.ibb.co/1tj5QX7c/01948646-97d3-4831-8300-191d69640741.jpg",
    linkedin: "https://www.linkedin.com/",
    email: "info@vdcbd.com",
    level: "director",
  },
  {
    id: "misho",
    name: "Mahmodul Hoque Misho",
    nameBn: "মাহমুদুল হক মিশো",
    role: "Founder & Design Director",
    roleBn: "প্রতিষ্ঠাতা ও ডিজাইন ডিরেক্টর",
    department: "Executive Leadership",
    departmentBn: "নির্বাহী নেতৃত্ব",
    specialty: "CAD & BIM (Civil)",
    specialtyBn: "ক্যাড ও বিআইএম (সিভিল)",
    image: "/partners/Mahmodul Hoque Misho.jpg",
    linkedin: "https://www.linkedin.com/in/mahmodul-hoque-790a1519a/",
    email: "mahmodulhoque25@gmail.com",
    level: "founder",
  },
  {
    id: "tushar",
    name: "Tushar Ahammed Khan",
    nameBn: "তুষার আহমেদ খান",
    role: "Head of Business Development",
    roleBn: "হেড অব বিজনেস ডেভেলপমেন্ট",
    department: "Executive Leadership",
    departmentBn: "নির্বাহী নেতৃত্ব",
    specialty: "Business Development & Strategic Growth",
    specialtyBn: "বিজনেস ডেভেলপমেন্ট ও স্ট্র্যাটেজিক গ্রোথ",
    image: "https://i.ibb.co/JjgCCJ91/Whats-App-Image-2026-09-04-at-11-11-11-PM.jpg",
    linkedin: "https://www.linkedin.com/",
    email: "info@vdcbd.com",
    level: "director",
  },
  {
    id: "nazmul",
    name: "Md. Nazmul Hasan",
    nameBn: "মোঃ নাজমুল হাসান",
    role: "Sr. Architect",
    roleBn: "সিনিয়র আর্কিটেক্ট",
    department: "Engineering & Design",
    departmentBn: "ইঞ্জিনিয়ারিং ও ডিজাইন",
    specialty: "Architectural Design & Space Planning",
    specialtyBn: "আর্কিটেকচারাল ডিজাইন ও স্পেস প্ল্যানিং",
    image: "/partners/Md. Nazmul Hasan.jpeg",
    linkedin: "https://www.linkedin.com/in/md-nazmul-hasan-54a396204/",
    email: "zahidulislamshovo@gmail.com",
    level: "engineer",
  },
  {
    id: "ratul",
    name: "Md. Tanvir Ahmed Ratul",
    nameBn: "মোঃ তানভীর আহমেদ রাতুল",
    role: "Lead Designer & Trainer",
    roleBn: "লিড ডিজাইনার ও ট্রেইনার",
    department: "Engineering & Design",
    departmentBn: "ইঞ্জিনিয়ারিং ও ডিজাইন",
    specialty: "3D Visualization & CAD/BIM Training",
    specialtyBn: "3D ভিজ্যুয়ালাইজেশন ও ক্যাড/বিআইএম প্রশিক্ষণ",
    image: "/partners/MD. TANVIR AHMED RATUL.jpeg",
    linkedin: "https://www.linkedin.com/",
    email: "info@vdcbd.com",
    level: "engineer",
  },
  {
    id: "maruf",
    name: "Md. Maruf Sarker",
    nameBn: "মোঃ মারুফ সরকার",
    role: "Software Engineer",
    roleBn: "সফটওয়্যার ইঞ্জিনিয়ার",
    department: "Software & Technology",
    departmentBn: "সফটওয়্যার ও প্রযুক্তি",
    specialty: "Full-Stack Web, AI & DevOps",
    specialtyBn: "ফুল-স্ট্যাক ওয়েব, এআই ও ডেভঅপ্স",
    image: "/partners/Md. Maruf Sarker.png",
    linkedin: "https://www.linkedin.com/in/mdmarufsarker/",
    email: "marufsarker.work@gmail.com",
    level: "engineer",
  },
  {
    id: "lailo",
    name: "Lailo Akter",
    nameBn: "লাইলো আক্তার",
    role: "Quantity Surveyor (QS)",
    roleBn: "কোয়ান্টিটি সার্ভেয়ার (QS)",
    department: "Estimation & Surveying",
    departmentBn: "এস্টিমেশন ও সার্ভেয়িং",
    specialty: "Cost Estimation & Quantity Surveying",
    specialtyBn: "কস্ট এস্টিমেশন ও পরিমাণ জরিপ",
    image: "/partners/Female.png",
    linkedin: "https://www.linkedin.com/in/lailo-akter-7a9675337",
    email: "lailoakter13@gmail.com",
    level: "surveyor",
  },
];

export default function TeamPage() {
  const { language } = useTranslation();
  const [activeTab, setActiveTab] = useState<"tree" | "grid">("tree");
  const [selectedDept, setSelectedDept] = useState<string>("all");

  const founderMisho = teamMembers.find((m) => m.id === "misho");
  const directorZahidul = teamMembers.find((m) => m.id === "zahidul");
  const headTushar = teamMembers.find((m) => m.id === "tushar");
  const engineerMaruf = teamMembers.find((m) => m.id === "maruf");
  const surveyorLailo = teamMembers.find((m) => m.id === "lailo");
  const architectNazmul = teamMembers.find((m) => m.id === "nazmul");
  const designerRatul = teamMembers.find((m) => m.id === "ratul");

  const departments = [
    { id: "all", label: language === "en" ? "All Departments" : "সকল ডিপার্টমেন্ট" },
    { id: "Executive Leadership", label: language === "en" ? "Executive Leadership" : "নির্বাহী নেতৃত্ব" },
    { id: "Engineering & Design", label: language === "en" ? "Engineering & Design" : "ইঞ্জিনিয়ারিং ও ডিজাইন" },
    { id: "Software & Technology", label: language === "en" ? "Software & Tech" : "সফটওয়্যার ও প্রযুক্তি" },
    { id: "Estimation & Surveying", label: language === "en" ? "Estimation & QS" : "এস্টিমেশন ও সার্ভেয়িং" },
  ];

  const filteredMembers =
    selectedDept === "all"
      ? teamMembers
      : teamMembers.filter((m) => m.department === selectedDept);

  return (
    <div className="text-foreground min-h-screen">
      <title>
        {language === "en"
          ? "Our Partners | Victory Design & Construction"
          : "আমাদের পার্টনারগণ | ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}
      </title>

      {/* Hero Header Section */}
      <section
        className="section section-surface-0 !pt-20 !pb-12 overflow-hidden border-b border-border"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% -10%, hsl(var(--primary) / 0.12), transparent)",
        }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/25 bg-primary/10 text-primary text-xs font-mono font-bold uppercase tracking-wider shadow-xs">
            <RiBuildingLine className="text-sm" />
            <span>{language === "en" ? "Civil Engineering & Architecture Partners" : "সিভিল ইঞ্জিনিয়ারিং ও আর্কিটেকচার পার্টনারগণ"}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-heading font-heading leading-tight">
            {language === "en" ? (
              <>
                Our <span className="text-primary">Partners</span>
              </>
            ) : (
              <>
                আমাদের <span className="text-primary">পার্টনারগণ</span>
              </>
            )}
          </h1>

          <p className="max-w-2xl mx-auto text-xs sm:text-sm text-muted-foreground leading-relaxed font-sans px-2">
            {language === "en"
              ? "Discover our collaborative network of founders, civil engineers, software specialists, and quantity surveyors working together as dedicated key partners."
              : "আমাদের প্রতিষ্ঠাতা, সিভিল ইঞ্জিনিয়ার, সফটওয়্যার স্পেশালিস্ট এবং কোয়ান্টিটি সার্ভেয়ার পার্টনারদের সমন্বিত দক্ষ টিম দেখে নিন।"}
          </p>

          {/* View Mode Toggle Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              onClick={() => setActiveTab("tree")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold font-heading transition-all cursor-pointer shadow-xs ${
                activeTab === "tree"
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-102"
                  : "bg-card border border-border text-muted-foreground hover:text-heading hover:border-primary/40"
              }`}
            >
              <RiFlowChart className="text-sm" />
              <span>{language === "en" ? "Structure View" : "স্ট্রাকচার ভিউ"}</span>
            </button>
            <button
              onClick={() => setActiveTab("grid")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold font-heading transition-all cursor-pointer shadow-xs ${
                activeTab === "grid"
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-102"
                  : "bg-card border border-border text-muted-foreground hover:text-heading hover:border-primary/40"
              }`}
            >
              <RiGroupLine className="text-sm" />
              <span>{language === "en" ? "Department View" : "ডিপার্টমেন্ট ভিউ"}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="section section-surface-1 py-8 sm:py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* TAB 1: TREE STRUCTURE VIEW */}
          {activeTab === "tree" && (
            <div className="space-y-8 animate-in fade-in duration-300">
              {/* TREE DIAGRAM CONTAINER */}
              <div className="relative bg-card/60 backdrop-blur-md border border-border/90 rounded-3xl p-4 sm:p-8 lg:p-12 shadow-sm blueprint-corners">
                <div className="blueprint-corners-inner" />

                {/* DESKTOP VIEW TREE (md and above) */}
                <div className="hidden md:flex flex-col items-center space-y-10 py-4 min-w-[650px] overflow-x-auto">
                  {/* EXECUTIVE FOUNDERS SECTION */}
                  <div className="text-center space-y-4">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[11px] font-mono font-bold uppercase tracking-widest">
                      <span>{language === "en" ? "Executive & Strategic Leadership" : "নির্বাহী ও স্ট্র্যাটেজিক নেতৃত্ব"}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 justify-center">
                      {directorZahidul && <TeamNodeCard member={directorZahidul} language={language} isRoot />}
                      {founderMisho && <TeamNodeCard member={founderMisho} language={language} isRoot />}
                      {headTushar && <TeamNodeCard member={headTushar} language={language} isRoot />}
                    </div>
                  </div>

                  {/* CONNECTING TREE BRANCH LINES */}
                  <div className="w-full flex flex-col items-center">
                    <div className="w-0.5 h-10 bg-gradient-to-b from-primary via-primary/60 to-primary/40 rounded-full" />
                    <div className="w-[60%] h-0.5 bg-primary/40 relative">
                      <div className="absolute left-0 top-0 bottom-0 w-2 h-2 -translate-x-1/2 -translate-y-1/3 rounded-full bg-primary" />
                      <div className="absolute right-0 top-0 bottom-0 w-2 h-2 translate-x-1/2 -translate-y-1/3 rounded-full bg-primary" />
                      <div className="absolute left-1/2 top-0 bottom-0 w-2 h-2 -translate-x-1/2 -translate-y-1/3 rounded-full bg-primary" />
                    </div>
                    <div className="w-[60%] flex justify-between">
                      <div className="w-0.5 h-8 bg-primary/30" />
                      <div className="w-0.5 h-8 bg-primary/30" />
                    </div>
                  </div>

                  {/* SPECIALIZED DOMAIN UNITS */}
                  <div className="w-full space-y-4">
                    <div className="text-center">
                      <span className="px-3 py-1 rounded-full bg-muted text-muted-foreground text-[10px] font-mono font-bold uppercase tracking-wider border border-border">
                        {language === "en" ? "Technical Engineering & Operations Partners" : "টেকনিক্যাল ইঞ্জিনিয়ারিং ও অপারেশনস পার্টনারবৃন্দ"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto items-start">
                      {/* Unit 1: Architectural & Design */}
                      <div className="flex flex-col items-center space-y-4 w-full">
                        <div className="flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-800 text-white dark:bg-blue-950 dark:text-blue-100 border border-blue-900 dark:border-blue-700 text-xs font-heading font-extrabold shadow-sm h-12 w-full text-center">
                          <RiBuildingLine className="text-sm text-blue-200 shrink-0" />
                          <span>{language === "en" ? "Architectural & Design Unit" : "আর্কিটেকচারাল ও ডিজাইন ইউনিট"}</span>
                        </div>
                        <div className="flex flex-col gap-4 items-center w-full">
                          {architectNazmul && <TeamNodeCard member={architectNazmul} language={language} />}
                          {designerRatul && <TeamNodeCard member={designerRatul} language={language} />}
                        </div>
                      </div>

                      {/* Unit 2: Software Engineering & AI */}
                      <div className="flex flex-col items-center space-y-4 w-full">
                        <div className="flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg bg-emerald-800 text-white dark:bg-emerald-950 dark:text-emerald-100 border border-emerald-900 dark:border-emerald-700 text-xs font-heading font-extrabold shadow-sm h-12 w-full text-center">
                          <RiCodeSSlashLine className="text-sm text-emerald-200 shrink-0" />
                          <span>{language === "en" ? "Software Engineering & AI Unit" : "সফটওয়্যার ইঞ্জিনিয়ারিং ও এআই ইউনিট"}</span>
                        </div>
                        {engineerMaruf && <TeamNodeCard member={engineerMaruf} language={language} />}
                      </div>

                      {/* Unit 3: Quantity Surveying & Estimation */}
                      <div className="flex flex-col items-center space-y-4 w-full">
                        <div className="flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg bg-amber-800 text-white dark:bg-amber-950 dark:text-amber-100 border border-amber-900 dark:border-amber-700 text-xs font-heading font-extrabold shadow-sm h-12 w-full text-center">
                          <RiCalculatorLine className="text-sm text-amber-200 shrink-0" />
                          <span>{language === "en" ? "Quantity Surveying & Estimation Unit" : "কোয়ান্টিটি সার্ভেয়ার ও এস্টিমেশন ইউনিট"}</span>
                        </div>
                        {surveyorLailo && <TeamNodeCard member={surveyorLailo} language={language} />}
                      </div>
                    </div>
                  </div>
                </div>

                {/* MOBILE VIEW VERTICAL TREE (Below md screen size) */}
                <div className="block md:hidden space-y-8 py-2">
                  {/* Executive Leadership */}
                  <div className="space-y-4">
                    <div className="text-center">
                      <span className="px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-mono font-bold uppercase tracking-widest">
                        {language === "en" ? "Executive Leadership" : "নির্বাহী নেতৃত্ব"}
                      </span>
                    </div>
                    <div className="flex flex-col items-center gap-4">
                      {directorZahidul && <TeamNodeCard member={directorZahidul} language={language} isRoot />}
                      {founderMisho && <TeamNodeCard member={founderMisho} language={language} isRoot />}
                      {headTushar && <TeamNodeCard member={headTushar} language={language} isRoot />}
                    </div>
                  </div>

                  {/* Connecting Vertical Line */}
                  <div className="flex flex-col items-center">
                    <div className="w-0.5 h-8 bg-gradient-to-b from-primary via-primary/60 to-primary/30 rounded-full" />
                    <div className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
                    <div className="w-0.5 h-8 bg-gradient-to-b from-primary/30 to-border rounded-full" />
                  </div>

                  {/* Architectural & Design Unit */}
                  <div className="space-y-4">
                    <div className="text-center">
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-800 text-white dark:bg-blue-950 dark:text-blue-100 border border-blue-900 dark:border-blue-700 text-xs font-heading font-extrabold shadow-sm">
                        <RiBuildingLine className="text-sm text-blue-200" />
                        <span>{language === "en" ? "Architectural & Design Unit" : "আর্কিটেকচারাল ও ডিজাইন ইউনিট"}</span>
                      </span>
                    </div>
                    <div className="flex flex-col items-center gap-4">
                      {architectNazmul && <TeamNodeCard member={architectNazmul} language={language} />}
                      {designerRatul && <TeamNodeCard member={designerRatul} language={language} />}
                    </div>
                  </div>

                  {/* Connecting Vertical Line */}
                  <div className="flex flex-col items-center">
                    <div className="w-0.5 h-6 bg-border" />
                  </div>

                  {/* Software & AI Unit */}
                  <div className="space-y-4">
                    <div className="text-center">
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-800 text-white dark:bg-emerald-950 dark:text-emerald-100 border border-emerald-900 dark:border-emerald-700 text-xs font-heading font-extrabold shadow-sm">
                        <RiCodeSSlashLine className="text-sm text-emerald-200" />
                        <span>{language === "en" ? "Software Engineering & AI Unit" : "সফটওয়্যার ইঞ্জিনিয়ারিং ও এআই ইউনিট"}</span>
                      </span>
                    </div>
                    <div className="flex justify-center">
                      {engineerMaruf && <TeamNodeCard member={engineerMaruf} language={language} />}
                    </div>
                  </div>

                  {/* Connecting Vertical Line */}
                  <div className="flex flex-col items-center">
                    <div className="w-0.5 h-6 bg-border" />
                  </div>

                  {/* Surveying & Estimation Unit */}
                  <div className="space-y-4">
                    <div className="text-center">
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-800 text-white dark:bg-amber-950 dark:text-amber-100 border border-amber-900 dark:border-amber-700 text-xs font-heading font-extrabold shadow-sm">
                        <RiCalculatorLine className="text-sm text-amber-200" />
                        <span>{language === "en" ? "Quantity Surveying & Estimation Unit" : "কোয়ান্টিটি সার্ভেয়ার ও এস্টিমেশন ইউনিট"}</span>
                      </span>
                    </div>
                    <div className="flex justify-center">
                      {surveyorLailo && <TeamNodeCard member={surveyorLailo} language={language} />}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DEPARTMENT FILTER GRID VIEW */}
          {activeTab === "grid" && (
            <div className="space-y-8 animate-in fade-in duration-300">
              {/* Filter Pills */}
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
                {departments.map((dept) => (
                  <button
                    key={dept.id}
                    onClick={() => setSelectedDept(dept.id)}
                    className={`px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-heading font-bold transition-all cursor-pointer border ${
                      selectedDept === dept.id
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-card border-border text-muted-foreground hover:text-heading hover:border-primary/40"
                    }`}
                  >
                    {dept.label}
                  </button>
                ))}
              </div>

              {/* Members Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6 lg:gap-8">
                {filteredMembers.map((member) => (
                  <TeamGridCard key={member.id} member={member} language={language} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* CTA Bottom Banner */}
      <section className="section section-surface-0 !py-16 border-t border-border">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold font-heading text-heading">
            {language === "en"
              ? "Want to collaborate with our engineering partners?"
              : "আমাদের ইঞ্জিনিয়ারিং পার্টনারদের সাথে কাজ করতে চান?"}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground font-sans max-w-xl mx-auto">
            {language === "en"
              ? "Whether you have a custom architectural design, structural engineering challenge, or software inquiry, our team is ready to assist."
              : "আপনার আর্কিটেকচারাল ডিজাইন, স্ট্রাকচারাল ইঞ্জিনিয়ারিং বা কনস্ট্রাকশন সংক্রান্ত যেকোনো তথ্যের জন্য আমাদের কল করুন।"}
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-bold font-heading hover:bg-primary/90 transition-all shadow-md hover:shadow-lg cursor-pointer"
            >
              <span>{language === "en" ? "Contact Our Team" : "যোগাযোগ করুন"}</span>
              <RiArrowRightLine className="text-base" />
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-card border border-border text-heading text-xs sm:text-sm font-bold font-heading hover:bg-muted transition-all cursor-pointer"
            >
              <span>{language === "en" ? "About Our Company" : "আমাদের সম্পর্কে বিস্তারিত"}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

// Tree Node Component
function TeamNodeCard({
  member,
  language,
  isRoot = false,
}: {
  member: TeamMember;
  language: string;
  isRoot?: boolean;
}) {
  const nameStr = language === "bn" ? member.nameBn : member.name;
  const roleStr = language === "bn" ? member.roleBn : member.role;
  const specStr = language === "bn" ? member.specialtyBn : member.specialty;

  return (
    <div
      className={`group relative bg-card border ${
        isRoot ? "border-primary/50 shadow-md" : "border-border/80 shadow-xs"
      } rounded-2xl p-4 sm:p-5 w-full max-w-[280px] sm:w-64 md:w-72 hover:border-primary transition-all duration-300 hover:shadow-lg hover:-translate-y-1 text-center flex flex-col items-center justify-between space-y-2 blueprint-corners h-[265px]`}
    >
      <div className="blueprint-corners-inner" />

      {/* Avatar */}
      <div className="relative w-20 h-20 sm:w-22 sm:h-22 rounded-full overflow-hidden border-2 border-primary/30 p-0.5 bg-muted shadow-sm group-hover:scale-105 transition-transform duration-300 shrink-0">
        <img
          src={member.image}
          alt={nameStr}
          className="w-full h-full object-cover rounded-full"
        />
      </div>

      {/* Details */}
      <div className="space-y-1 w-full flex-1 flex flex-col justify-center">
        <h3 className="font-heading font-extrabold text-sm sm:text-base text-heading group-hover:text-primary transition-colors truncate">
          {nameStr}
        </h3>
        <p className="text-[11px] font-mono font-bold text-primary uppercase tracking-wide">
          {roleStr}
        </p>
        <p className="text-[10px] text-muted-foreground font-medium line-clamp-2">
          {specStr}
        </p>
      </div>

      {/* Social Actions */}
      <div className="flex items-center justify-center gap-2 pt-2 border-t border-border/60 w-full shrink-0">
        {member.linkedin && (
          <a
            href={member.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="w-7 h-7 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition-all text-sm"
            title="LinkedIn Profile"
          >
            <RiLinkedinBoxFill />
          </a>
        )}
        {member.email && (
          <a
            href={`mailto:${member.email}`}
            className="w-7 h-7 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition-all text-sm"
            title="Send Email"
          >
            <RiMailLine />
          </a>
        )}
      </div>
    </div>
  );
}

// Department Grid Card Component
function TeamGridCard({
  member,
  language,
}: {
  member: TeamMember;
  language: string;
}) {
  const nameStr = language === "bn" ? member.nameBn : member.name;
  const roleStr = language === "bn" ? member.roleBn : member.role;
  const specStr = language === "bn" ? member.specialtyBn : member.specialty;
  const deptStr = language === "bn" ? member.departmentBn : member.department;

  return (
    <div className="group rounded-2xl border border-border bg-card overflow-hidden hover:border-primary/50 hover:shadow-lg transition-all duration-300 blueprint-corners flex flex-col justify-between h-full w-full max-w-sm mx-auto sm:max-w-none">
      <div className="blueprint-corners-inner" />

      {/* Top Image */}
      <div className="relative aspect-[4/4.5] w-full bg-muted overflow-hidden shrink-0">
        <img
          src={member.image}
          alt={nameStr}
          className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-103"
        />

        {/* Desktop Hover Social Overlay */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 hidden sm:flex items-center justify-center gap-3">
          {member.linkedin && (
            <a
              href={member.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 rounded-xl bg-white text-primary flex items-center justify-center transition-all hover:scale-110 shadow-md text-lg"
              title="LinkedIn"
            >
              <RiLinkedinBoxFill />
            </a>
          )}
          {member.email && (
            <a
              href={`mailto:${member.email}`}
              className="w-9 h-9 rounded-xl bg-white text-primary flex items-center justify-center transition-all hover:scale-110 shadow-md text-lg"
              title="Email"
            >
              <RiMailLine />
            </a>
          )}
        </div>
      </div>

      {/* Info Body */}
      <div className="p-4 sm:p-5 space-y-2 text-center flex-1 flex flex-col justify-between">
        <div className="space-y-1">
          <h3 className="font-heading font-extrabold text-sm sm:text-base text-heading group-hover:text-primary transition-colors line-clamp-1">
            {nameStr}
          </h3>
          <p className="text-[11px] sm:text-xs font-mono font-bold text-primary uppercase tracking-wide">
            {roleStr}
          </p>
          <p className="text-xs text-muted-foreground font-medium font-sans line-clamp-2 pt-1">
            {specStr}
          </p>
        </div>

        {/* Mobile & Accessible Social Row */}
        <div className="flex sm:hidden items-center justify-center gap-2 pt-3 mt-2 border-t border-border/60">
          {member.linkedin && (
            <a
              href={member.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="w-8 h-8 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition-all text-base"
              title="LinkedIn Profile"
            >
              <RiLinkedinBoxFill />
            </a>
          )}
          {member.email && (
            <a
              href={`mailto:${member.email}`}
              className="w-8 h-8 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition-all text-base"
              title="Send Email"
            >
              <RiMailLine />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
