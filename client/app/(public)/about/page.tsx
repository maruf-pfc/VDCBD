"use client";

import { CmsContent } from "@/components/cms-content";
import { useTranslation } from "@/hooks/useTranslation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { serviceService } from "@/services/service.service";
import {
  RiCompass3Line,
  RiBuilding4Line,
  RiShieldCheckLine,
  RiUserStarLine,
  RiGroupLine,
  RiLightbulbLine,
  RiLinkedinBoxFill,
  RiInstagramFill,
  RiMailLine,
  RiUser3Line,
  RiBuilding2Line,
  RiSettings4Line,
  RiShareLine,
  RiBuildingLine,
  RiPencilRulerLine,
  RiHammerLine,
  RiBox3Line,
} from "react-icons/ri";

function getServiceIcon(name?: string) {
  const cls = "text-base";
  switch (name) {
    case "beam":         return <RiBuilding2Line className={cls} />;
    case "settings":     return <RiSettings4Line className={cls} />;
    case "network":      return <RiShareLine className={cls} />;
    case "architecture": return <RiBuildingLine className={cls} />;
    case "interior":     return <RiPencilRulerLine className={cls} />;
    case "construction": return <RiHammerLine className={cls} />;
    default:             return <RiBox3Line className={cls} />;
  }
}

const getValues = (language: string) => [
  {
    icon: RiLightbulbLine,
    title: language === "en" ? "Innovative Design Approach" : "উদ্ভাবনী ডিজাইন দৃষ্টিভঙ্গি",
    desc: language === "en" 
      ? "We blend creative architectural solutions with structural precision for future-proof designs."
      : "ভবিষ্যতের উপযোগী ডিজাইনের জন্য আমরা সৃজনশীল আর্কিটেকচারাল সলিউশনের সাথে স্ট্রাকচারাল নিখুঁততার সমন্বয় ঘটাই।"
  },
  {
    icon: RiShieldCheckLine,
    title: language === "en" ? "Quality Construction Standards" : "মানসম্মত নির্মাণ মানদণ্ড",
    desc: language === "en"
      ? "No compromises. We strictly follow BNBC codes and premium material validation."
      : "কোনো আপস নয়। আমরা কঠোরভাবে BNBC কোড এবং উন্নতমানের নির্মাণ সামগ্রী ব্যবহার নিশ্চিত করি।"
  },
  {
    icon: RiGroupLine,
    title: language === "en" ? "Client-Centered Management" : "ক্লায়েন্ট-কেন্দ্রিক ব্যবস্থাপনা",
    desc: language === "en"
      ? "Your goals drive our engineering. We align every layout dynamically with your vision."
      : "আপনার লক্ষ্যই আমাদের প্রকৌশলের মূল চালিকাশক্তি। আমরা প্রতিটি নকশা আপনার চাহিদামতো তৈরি করি।"
  },
  {
    icon: RiUserStarLine,
    title: language === "en" ? "Professional Engineering Expertise" : "পেশাদার প্রকৌশল দক্ষতা",
    desc: language === "en"
      ? "Led by highly qualified structural, architectural, and electrical design practitioners."
      : "উচ্চ যোগ্যতাসম্পন্ন স্ট্রাকচারাল, আর্কিটেকচারাল এবং ইলেকট্রিক্যাল ডিজাইন বিশেষজ্ঞদের দ্বারা পরিচালিত।"
  }
];

const getServices = (language: string) => 
  language === "en" ? [
    "Architectural Design",
    "Structural Design",
    "Interior Design",
    "Construction Management",
    "Engineering Consultancy",
    "Project Supervision",
    "Estimation & Costing",
    "Renovation & Space Planning"
  ] : [
    "আর্কিটেকচারাল ডিজাইন",
    "স্ট্রাকচারাল ডিজাইন",
    "ইন্টেরিয়র ডিজাইন",
    "কনস্ট্রাকশন ম্যানেজমেন্ট",
    "ইঞ্জিনিয়ারিং কনসালটেন্সি",
    "প্রজেক্ট সুপারভিশন",
    "এস্টিমেশন ও কস্টিং",
    "রেনোভেশন ও স্পেস প্ল্যানিং"
  ];

const getTeam = (language: string) => [
  {
    name: language === "en" ? "Engr. Zahidul Islam" : "ইঞ্জি. জাহিদুল ইসলাম",
    role: language === "en" ? "Founder & Project Director" : "প্রতিষ্ঠাতা ও প্রজেক্ট ডিরেক্টর",
    specialty: language === "en" ? "Project Management & Construction Direction" : "প্রজেক্ট ম্যানেজমেন্ট ও কনস্ট্রাকশন নির্দেশনা",
    image: "/partners/Engr. Zahidul Islam.jpeg",
    linkedin: "https://www.linkedin.com/",
    email: "info@vdcbd.com"
  },
  {
    name: "Mahmodul Hoque Misho",
    role: language === "en" ? "Founder & Design Director" : "প্রতিষ্ঠাতা ও ডিজাইন ডিরেক্টর",
    specialty: language === "en" ? "CAD & BIM (Civil)" : "ক্যাড ও বিআইএম (সিভিল)",
    image: "/partners/Mahmodul Hoque Misho.jpg",
    linkedin: "https://www.linkedin.com/in/mahmodul-hoque-790a1519a/",
    email: "mahmodulhoque25@gmail.com"
  },
  {
    name: language === "en" ? "Md. Nazmul Hasan" : "মোঃ নাজমুল হাসান",
    role: language === "en" ? "Sr. Architect" : "সিনিয়র আর্কিটেক্ট",
    specialty: language === "en" ? "Architectural Design & Space Planning" : "আর্কিটেকচারাল ডিজাইন ও স্পেস প্ল্যানিং",
    image: "/partners/Md. Nazmul Hasan.jpeg",
    linkedin: "https://www.linkedin.com/in/md-nazmul-hasan-54a396204/",
    email: "zahidulislamshovo@gmail.com"
  },
  {
    name: language === "en" ? "Md. Tanvir Ahmed Ratul" : "মোঃ তানভীর আহমেদ রাতুল",
    role: language === "en" ? "Lead Designer & Trainer" : "লিড ডিজাইনার ও ট্রেইনার",
    specialty: language === "en" ? "3D Visualization & CAD/BIM Training" : "3D ভিজ্যুয়ালাইজেশন ও ক্যাড/বিআইএম প্রশিক্ষণ",
    image: "/partners/MD. TANVIR AHMED RATUL.jpeg",
    linkedin: "https://www.linkedin.com/",
    email: "info@vdcbd.com"
  },
  {
    name: "Md. Maruf Sarker",
    role: language === "en" ? "Software Engineer" : "সফটওয়্যার ইঞ্জিনিয়ার",
    specialty: language === "en" ? "Full-Stack Web, AI & DevOps" : "ফুল-স্ট্যাক ওয়েব, এআই ও ডেভঅপ্স",
    image: "/partners/Md. Maruf Sarker.png",
    linkedin: "https://www.linkedin.com/in/mdmarufsarker/",
    email: "marufsarker.work@gmail.com"
  },
  {
    name: language === "en" ? "Lailo Akter" : "লাইলো আক্তার",
    role: language === "en" ? "Quantity Surveyor (QS)" : "কোয়ান্টিটি সার্ভেয়ার (QS)",
    specialty: language === "en" ? "Cost Estimation & Quantity Surveying" : "কস্ট এস্টিমেশন ও পরিমাণ জরিপ",
    image: "/partners/Female.png",
    linkedin: "https://www.linkedin.com/in/lailo-akter-7a9675337",
    email: "lailoakter13@gmail.com"
  },
];

export default function AboutPage() {
  const { language } = useTranslation();
  const values = getValues(language);
  const services = getServices(language);
  const team = getTeam(language);

  const { data: servicesData } = useQuery({
    queryKey: ["services-about"],
    queryFn: () => serviceService.getAll(true),
  });
  const dbServices = servicesData?.data ?? [];
  const servicesList = dbServices.length > 0
    ? dbServices.map((s) => ({ title: s.title, iconName: s.iconName, id: s.id }))
    : services.map((s) => ({ title: s, iconName: "architecture", id: "" }));

  return (
    <div className="about-gsap-load text-foreground">
      <title>{language === "en" ? "About Us | Victory Design & Construction" : "আমাদের সম্পর্কে | ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}</title>

      {/* Hero Banner */}
      <section
        className="section section-surface-0 !pt-20 !pb-12 overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% -10%, hsl(var(--primary) / 0.12), transparent)",
        }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <span className="inline-block px-4 py-1.5 rounded border border-primary/20 bg-primary/5 text-primary text-xs font-mono font-bold uppercase tracking-wider shadow-sm">
            {language === "en" ? "Victory Design & Construction" : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-heading font-heading leading-tight">
            {language === "en" ? "Building Modern Spaces with" : "আধুনিক স্পেস বিনির্মাণে"}<br />
            <span className="text-primary font-bold">
              {language === "en" ? "Trust, Innovation, and Excellence" : "আস্থা, উদ্ভাবন এবং শ্রেষ্ঠত্ব"}
            </span>
          </h1>
          <p className="max-w-3xl mx-auto text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {language === "en"
              ? "Victory Design & Construction is a forward-thinking architectural, structural, and construction consultancy company dedicated to delivering innovative design solutions and high-quality project execution across Bangladesh."
              : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন হলো একটি আধুনিক আর্কিটেকচারাল, স্ট্রাকচারাল এবং কনস্ট্রাকশন কনসালটেন্সি কোম্পানি, যা বাংলাদেশজুড়ে উদ্ভাবনী ডিজাইন সলিউশন এবং মানসম্পন্ন প্রজেক্ট বাস্তবায়নে নিবেদিতপ্রাণ।"}
          </p>
        </div>
      </section>

      {/* Who We Are Split */}
      <section className="section section-surface-1 py-12 sm:py-16">
        <div className="section-inner grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-0.5 w-8 bg-primary rounded-full" />
              <span className="text-xs font-mono font-bold text-primary uppercase tracking-widest">
                {language === "en" ? "Who We Are" : "আমরা কে"}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-heading font-heading">
              {language === "en" ? "Victory Design & Construction" : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}
            </h2>
            <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed font-sans">
              {language === "en"
                ? "Victory Design & Construction is a modern engineering and construction consultancy firm committed to transforming ideas into functional, sustainable, and visually compelling spaces."
                : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন হলো একটি আধুনিক ইঞ্জিনিয়ারিং এবং কনস্ট্রাকশন কনসালটেন্সি প্রতিষ্ঠান যা গ্রাহকের ভাবনাকে বাস্তবসম্মত, টেকসই এবং দৃষ্টিনন্দন স্পেসে রূপান্তর করতে প্রতিশ্রুতিবদ্ধ।"}
            </p>
            <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed font-sans">
              {language === "en"
                ? "With expertise in architectural design, structural planning, interior solutions, and construction management, we provide complete end-to-end services for residential, commercial, and industrial projects."
                : "আর্কিটেকচারাল ডিজাইন, স্ট্রাকচারাল প্ল্যানিং, ইন্টেরিয়র সলিউশন এবং কনস্ট্রাকশন ম্যানেজমেন্টে দক্ষতাসহ আমরা আবাসিক, বাণিজ্যিক এবং শিল্প প্রজেক্টের জন্য সম্পূর্ণ সেবা প্রদান করে থাকি।"}
            </p>
            <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed font-sans">
              {language === "en"
                ? "Our mission is to combine creativity, technical precision, and client-focused collaboration to deliver projects that meet the highest standards of quality and professionalism. We believe that every structure should reflect innovation, durability, and purpose. From concept development to project completion, our team works with dedication, transparency, and attention to detail to ensure successful outcomes for every client."
                : "আমাদের লক্ষ্য হলো সৃজনশীলতা, প্রযুক্তিগত নির্ভুলতা এবং ক্লায়েন্ট-বান্ধব সহযোগিতার সমন্বয়ে সর্বোচ্চ পেশাদারিত্ব বজায় রেখে প্রজেক্ট সম্পন্ন করা। আমরা বিশ্বাস করি প্রতিটি স্থাপনাতেই উদ্ভাবন, স্থায়িত্ব এবং উদ্দেশ্যের প্রতিফলন থাকা উচিত। প্রাথমিক ধারণা থেকে শুরু করে কাজ সম্পন্ন হওয়া পর্যন্ত আমাদের টিম সততা, স্বচ্ছতা ও সূক্ষ্মতার সাথে কাজ করে।"}
            </p>
          </div>

          <div className="lg:col-span-5 relative rounded border border-border bg-card p-8 sm:p-10 shadow-sm blueprint-corners">
            <div className="blueprint-corners-inner" />
            <RiCompass3Line className="text-4xl text-primary mb-4 animate-pulse" />
            
            {/* Vision */}
            <div className="space-y-2 mb-8">
              <h3 className="text-base font-bold text-heading font-heading">
                {language === "en" ? "Our Vision" : "আমাদের লক্ষ্য ও স্বপ্ন"}
              </h3>
              <CmsContent
                identifier="about-company-vision"
                fallback={language === "en" 
                  ? "To become one of Bangladesh’s most trusted and innovative construction and consultancy companies by delivering modern engineering solutions that inspire confidence and long-term value."
                  : "আধুনিক ইঞ্জিনিয়ারিং সলিউশন প্রদানের মাধ্যমে ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশনকে বাংলাদেশের অন্যতম বিশ্বস্ত ও উদ্ভাবনী কনস্ট্রাকশন ও কনসালটেন্সি প্রতিষ্ঠান হিসেবে গড়ে তোলা যা দীর্ঘমেয়াদী মূল্য তৈরি করবে।"}
                className="text-xs sm:text-sm text-muted-foreground leading-relaxed"
                as="p"
              />
            </div>

            {/* Mission */}
            <div className="space-y-2 border-t border-border/60 pt-6">
              <h3 className="text-base font-bold text-heading font-heading">
                {language === "en" ? "Our Mission" : "আমাদের মূল লক্ষ্য"}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {language === "en"
                  ? "Our mission is to provide high-quality architectural and construction services through innovation, integrity, technical excellence, and a strong commitment to client satisfaction."
                  : "আমাদের লক্ষ্য হলো সততা, প্রযুক্তিগত শ্রেষ্ঠত্ব এবং ক্লায়েন্টদের সন্তুষ্টির ওপর জোর দিয়ে উদ্ভাবনী ও উচ্চমানের আর্কিটেকচারাল এবং কনস্ট্রাকশন সেবা প্রদান করা।"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="section section-surface-0 py-12 sm:py-16">
        <div className="section-inner space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="flex justify-center items-center gap-3">
            <div className="h-0.5 w-6 bg-primary rounded-full" />
            <span className="text-xs font-mono font-bold text-primary uppercase tracking-widest">
              {language === "en" ? "Why Choose Us" : "কেন আমাদের নির্বাচন করবেন"}
            </span>
            <div className="h-0.5 w-6 bg-primary rounded-full" />
          </div>
          <h2 className="text-2xl font-bold text-heading font-heading">
            {language === "en" ? "Our Core Values" : "আমাদের মূল মূল্যবোধসমূহ"}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {language === "en"
              ? "The guiding principles driving our design execution, site safety guidelines, and client relationships."
              : "আমাদের ডিজাইন সম্পাদন, সাইট নিরাপত্তা গাইডলাইন এবং গ্রাহক সম্পর্কের মূল চালিকাশক্তি।"}
          </p>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {values.map((v, i) => {
            const Icon = v.icon;
            return (
              <div
                key={i}
                className="rounded border border-border bg-card p-6 space-y-4 hover:border-primary/40 hover:shadow-md transition-all duration-300 group blueprint-corners"
              >
                <div className="blueprint-corners-inner" />
                <div className="w-10 h-10 rounded bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                  <Icon className="text-xl" />
                </div>
                <h3 className="font-heading font-bold text-sm text-heading">{v.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed font-sans">{v.desc}</p>
              </div>
            );
          })}
        </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="section section-surface-2">
        <div className="section-inner space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-mono font-bold text-primary uppercase tracking-widest">
              {language === "en" ? "Specialized Operations" : "বিশেষায়িত সেবাসমূহ"}
            </span>
            <h2 className="text-2xl font-bold text-heading font-heading">
              {language === "en" ? "Our Services" : "আমাদের সেবাসমূহ"}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {language === "en"
                ? "Complete engineering blueprints, estimations, project management, and luxury interiors tailored to your space."
                : "আপনার স্পেসের সুবিধার্থে সম্পূর্ণ ইঞ্জিনিয়ারিং ব্লুপ্রিন্ট, প্রজেক্ট ম্যানেজমেন্ট এবং কাস্টম ইন্টেরিয়র ডিজাইন সেবা।"}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {servicesList.map((service, i) => {
              const CardContent = (
                <>
                  <div className="blueprint-corners-inner" />
                  <div className="w-8 h-8 rounded bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                    {getServiceIcon(service.iconName)}
                  </div>
                  <span className="font-heading font-bold text-xs text-heading group-hover:text-primary transition-colors">
                    {service.title}
                  </span>
                </>
              );

              if (service.id) {
                return (
                  <Link
                    key={service.id}
                    href={`/services/${service.id}`}
                    className="rounded border border-border bg-card p-6 flex items-center gap-4 hover:border-primary/40 transition-all duration-300 shadow-sm blueprint-corners group cursor-pointer hover:shadow-md"
                  >
                    {CardContent}
                  </Link>
                );
              }

              return (
                <div
                  key={i}
                  className="rounded border border-border bg-card p-6 flex items-center gap-4 hover:border-primary/40 transition-all duration-300 shadow-sm blueprint-corners group"
                >
                  {CardContent}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Team Members Section */}
      <section className="section section-surface-1">
        <div className="section-inner space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="flex justify-center items-center gap-3">
            <div className="h-0.5 w-6 bg-primary/80 rounded-full" />
            <span className="text-xs font-mono font-bold text-primary uppercase tracking-widest">
              {language === "en" ? "Our Key Partners" : "আমাদের কি পার্টনারগণ"}
            </span>
            <div className="h-0.5 w-6 bg-primary/80 rounded-full" />
          </div>
          <h2 className="text-2xl font-bold text-heading font-heading">
            {language === "en" ? "Our Partners" : "আমাদের পার্টনারগণ"}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {language === "en"
              ? "A dedicated group of architects, engineers, and project specialists collaborating to bring your visions to life."
              : "স্থাপত্যবিদ, প্রকৌশলী ও প্রজেক্ট স্পেশালিস্টদের একটি দক্ষ দল যা আপনার স্বপ্ন বাস্তবায়নে সদা প্রস্তুত।"}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-6">
          {team.map((member, i) => (
            <div
              key={i}
              className="group rounded border border-border bg-card overflow-hidden hover:border-primary/30 hover:shadow-md transition-all duration-300 blueprint-corners"
            >
              <div className="blueprint-corners-inner" />
              {/* Image with zoom effect */}
              <div className="relative aspect-[4/5] bg-muted overflow-hidden">
                {member.image ? (
                  <img
                    src={member.image}
                    alt={member.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-primary/5 text-primary/30">
                    <RiUser3Line className="text-5xl" />
                  </div>
                )}
                {/* Overlay social actions */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-3">
                  {member.linkedin && (
                    <a
                      href={member.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded bg-white text-primary flex items-center justify-center transition-all hover:scale-105 shadow-md"
                      title="LinkedIn"
                    >
                      <RiLinkedinBoxFill className="text-base" />
                    </a>
                  )}
                  {member.email && (
                    <a
                      href={`mailto:${member.email}`}
                      className="w-8 h-8 rounded bg-white text-primary flex items-center justify-center transition-all hover:scale-105 shadow-md"
                      title="Email"
                    >
                      <RiMailLine className="text-base" />
                    </a>
                  )}
                </div>
              </div>

              {/* Info panel */}
              <div className="p-5 space-y-1 text-center">
                <h3 className="font-heading font-bold text-xs text-heading truncate group-hover:text-primary transition-colors">
                  {member.name}
                </h3>
                <p className="text-[10px] font-mono font-bold text-primary uppercase tracking-wide">
                  {member.role}
                </p>
                <p className="text-[10px] text-muted-foreground font-medium font-sans">
                  {member.specialty}
                </p>
              </div>
            </div>
          ))}
        </div>
        </div>
      </section>

      {/* Start project CTA banner */}
      <section className="section section-surface-0 !pb-24">
        <div className="section-inner">
        <div className="relative rounded-3xl overflow-hidden bg-primary text-white p-8 sm:p-12 md:p-16 shadow-xl border border-primary/20">
          
          {/* Concentric rings on the right */}
          <div className="absolute -right-32 top-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-white/[0.03] pointer-events-none" />
          <div className="absolute -right-24 top-1/2 -translate-y-1/2 w-[580px] h-[580px] rounded-full bg-white/[0.06] pointer-events-none" />
          <div className="absolute -right-16 top-1/2 -translate-y-1/2 w-[460px] h-[460px] rounded-full bg-white/[0.09] pointer-events-none" />
          <div className="absolute -right-8 top-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full bg-white/[0.12] pointer-events-none" />
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[220px] h-[220px] rounded-full bg-white/[0.15] pointer-events-none" />
          <div className="absolute right-8 top-1/2 -translate-y-1/2 w-[100px] h-[100px] rounded-full bg-white/[0.18] pointer-events-none" />

          <div className="relative z-10 max-w-2xl space-y-6 text-left">
            <h2 className="text-3xl sm:text-4xl font-heading font-extrabold tracking-tight text-white leading-tight">
              {language === "en" ? "Let's Get In Touch." : "আসুন যোগাযোগ করি।"}
            </h2>
            
            <p className="text-xs sm:text-sm text-white/85 leading-relaxed font-sans max-w-xl">
              {language === "en"
                ? "We are committed to delivering innovative design solutions, quality construction, and reliable engineering consultancy tailored to your needs."
                : "আমরা আপনার প্রয়োজন অনুযায়ী উদ্ভাবনী ডিজাইন সলিউশন, মানসম্মত নির্মাণ এবং নির্ভরযোগ্য ইঞ্জিনিয়ারিং পরামর্শ প্রদানে প্রতিশ্রুতিবদ্ধ।"}
            </p>
            
            <div className="flex flex-wrap gap-4 pt-2">
              <a
                href="tel:+8801779481486"
                className="inline-flex items-center justify-between gap-3 px-6 py-3 rounded-full bg-zinc-950 text-white hover:bg-zinc-900 transition-all hover:scale-105 duration-200 text-xs font-heading font-bold uppercase tracking-wider shadow-lg cursor-pointer"
              >
                <span>{language === "en" ? "Call Our Engineers Now" : "আমাদের ইঞ্জিনিয়ারদের কল করুন"}</span>
                <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-zinc-500 via-zinc-200 to-zinc-100 shadow-[inset_-1px_-1px_2px_rgba(0,0,0,0.6),0_1px_1px_rgba(255,255,255,0.4)]" />
              </a>
              <a
                href="https://calendly.com/mmsmaruf-official/new-meeting"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between gap-3 px-6 py-3 rounded-full bg-zinc-950 text-white hover:bg-zinc-900 transition-all hover:scale-105 duration-200 text-xs font-heading font-bold uppercase tracking-wider shadow-lg cursor-pointer"
              >
                <span>{language === "en" ? "Schedule a Meeting" : "মিটিং সিডিউল করুন"}</span>
                <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-zinc-500 via-zinc-200 to-zinc-100 shadow-[inset_-1px_-1px_2px_rgba(0,0,0,0.6),0_1px_1px_rgba(255,255,255,0.4)]" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
    </div>
  );
}
