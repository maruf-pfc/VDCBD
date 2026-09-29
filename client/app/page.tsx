"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTranslation } from "@/hooks/useTranslation";
import {
  RiArrowRightLine,
  RiArrowLeftLine,
  RiBuildingLine,
  RiGraduationCapLine,
  RiMedalLine,
  RiTeamLine,
  RiServiceLine,
  RiDoubleQuotesL,
  RiCloseLine,
  RiBuilding2Line,
  RiBuilding3Line,
  RiBuilding4Line,
  RiHomeOfficeLine,
  RiSettings4Line,
  RiShareLine,
  RiPencilRulerLine,
  RiHammerLine,
  RiCheckboxCircleLine,
  RiCheckDoubleLine,
  RiStarFill,
  RiBookOpenLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCodeSSlashLine,
  RiLayoutMasonryLine,
  RiRobotLine,
  RiArrowRightUpLine,
  RiComputerLine,
  RiCloudLine,
  RiSparklingLine,
} from "react-icons/ri";
import { courseService } from "@/services/course.service";
import { projectService } from "@/services/project.service";
import { serviceService } from "@/services/service.service";
import { partnerService } from "@/services/partner.service";
import type { CourseResponseDto, ServiceResponseDto, PartnerResponseDto } from "@/types";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { CmsContent } from "@/components/cms-content";
import { FaqAccordion } from "@/components/faq-accordion";
import { SeminarsSection } from "@/components/seminars-section";
import OrbitingTestimonials from "@/components/orbiting-testimonials";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

function AnimatedCounter({ value }: { value: string }) {
  const numericString = value.replace(/[^0-9]/g, "");
  const target = parseInt(numericString, 10) || 0;
  const suffix = value.replace(/[0-9,]/g, "");
  const [count, setCount] = useState(0);
  const elementRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let observer: IntersectionObserver | null = null;
    let animationFrameId: number;

    const startAnimation = () => {
      const duration = 1800; // 1.8 seconds kinetic easing duration
      const startTime = performance.now();

      const updateCount = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Decelerating easeOutQuad formula
        const easeProgress = progress * (2 - progress);
        const currentCount = Math.floor(easeProgress * target);
        setCount(currentCount);

        if (progress < 1) {
          animationFrameId = requestAnimationFrame(updateCount);
        } else {
          setCount(target);
        }
      };

      animationFrameId = requestAnimationFrame(updateCount);
    };

    if (elementRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            startAnimation();
            if (observer) observer.disconnect();
          }
        },
        { threshold: 0.1 }
      );
      observer.observe(elementRef.current);
    }

    return () => {
      if (observer) observer.disconnect();
      cancelAnimationFrame(animationFrameId);
    };
  }, [target]);

  const formattedCount = value.includes(",")
    ? new Intl.NumberFormat("en-US").format(count)
    : count.toString();

  return (
    <span ref={elementRef}>
      {formattedCount}
      {suffix}
    </span>
  );
}

function formatPrice(price: number) {
  return "৳" + new Intl.NumberFormat("en-BD", {
    maximumFractionDigits: 0,
  }).format(price);
}

function getCourseImage(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("autocad")) {
    return "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80";
  }
  if (t.includes("revit")) {
    return "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80";
  }
  if (t.includes("interior")) {
    return "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&auto=format&fit=crop&q=80";
  }
  if (t.includes("structural") || t.includes("etabs")) {
    return "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80";
  }
  return "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&auto=format&fit=crop&q=80";
}

type ServiceType = any;

function getServiceBannerImage(service: ServiceType): string {
  if (service.imageUrl && service.imageUrl.trim() !== "") {
    return service.imageUrl;
  }
  
  const title = (service.title || "").toLowerCase();
  
  if (title.includes("web") || title.includes("mern") || title.includes("dotnet") || title.includes("full-stack") || title.includes("software") || title.includes("code")) {
    return "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&auto=format&fit=crop&q=80";
  }
  if (title.includes("cms") || title.includes("wordpress") || title.includes("webflow")) {
    return "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80";
  }
  if (title.includes("automation") || title.includes("n8n") || title.includes("pipeline") || title.includes("workflow")) {
    return "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&auto=format&fit=crop&q=80";
  }
  if (title.includes("revit") || title.includes("model") || title.includes("architect")) {
    return "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80";
  }
  if (title.includes("structur") || title.includes("concrete") || title.includes("beam") || title.includes("etabs")) {
    return "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80";
  }
  if (title.includes("mep") || title.includes("hvac") || title.includes("pipe") || title.includes("plumb")) {
    return "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800&auto=format&fit=crop&q=80";
  }
  if (title.includes("bim") || title.includes("manag") || title.includes("coordinat") || title.includes("network")) {
    return "https://images.unsplash.com/photo-1531538606174-0f90ff5dce83?w=800&auto=format&fit=crop&q=80";
  }
  if (title.includes("interior") || title.includes("furnit") || title.includes("room")) {
    return "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&auto=format&fit=crop&q=80";
  }
  
  return "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?w=800&auto=format&fit=crop&q=80";
}

const stats = [
  { label: "Completed Projects", value: "50+", icon: RiBuildingLine },
  { label: "Running Projects", value: "12+", icon: RiServiceLine },
  { label: "Students Trained", value: "2,500+", icon: RiTeamLine },
  { label: "Professional Instructors", value: "10+", icon: RiGraduationCapLine },
  { label: "Technical Courses", value: "15+", icon: RiMedalLine },
];

const services = [
  {
    title: "Architectural Design & Revit Modeling",
    description: "Modern space planning, 2D/3D visualization, and BNBC-compliant layouts modeled from LOD 100 to 500 in Revit.",
    details: "Our architectural layouts prioritize natural daylight, efficient zoning, and sustainable materials. We handle everything from concept design and zoning permissions to final construction drawings.",
    iconName: "architecture",
    features: ["Space planning", "2D floor plans", "3D exterior rendering", "BNBC zoning guidelines"],
    workflowSteps: ["Client Brief", "Concept Design", "3D Visualization", "Zoning Approval"],
    category: "Design",
    completedProjects: "45+",
  },
  {
    title: "Structural Engineering & Analysis",
    description: "Detailed safety analysis, BNBC-compliant structural designs, ETABS modeling, and cost-efficient reinforcement drafting.",
    details: "Using state-of-the-art software like ETABS, SAFE, and Revit, we deliver high-performance structural systems optimized for seismic loads, wind resistance, and optimal steel-to-concrete ratios.",
    iconName: "beam",
    features: ["Seismic resistance", "ETABS analysis", "Soil analysis matching", "Cost-optimized steel"],
    workflowSteps: ["Soil Report Review", "Load Calculation", "ETABS Modeling", "Reinforcement Drafting"],
    category: "Structural",
    completedProjects: "38+",
  },
  {
    title: "MEP Coordination & Routing",
    description: "Full MEP coordination using Revit, routing mechanical ducts, electrical conduits, and plumbing networks to ensure a clash-free installation.",
    details: "We run detailed Navisworks clash reports and system routing optimization to resolve spatial issues before fabrication, saving substantial construction costs and time.",
    iconName: "settings",
    features: ["Mechanical duct routing", "Electrical conduit modeling", "Plumbing layouts", "Navisworks clash detection"],
    workflowSteps: ["Routing & System Planning", "Individual System Layouts", "Inter-disciplinary Coordination", "Clash Resolution & Delivery"],
    category: "MEP",
    completedProjects: "28+",
  },
  {
    title: "BIM Management & Coordination",
    description: "Professional BIM project management, establishing the BIM Execution Plan (BEP), setting up Common Data Environments (CDE), and workshared models.",
    details: "We oversee model federation, run coordination meetings, and ensure strict compliance with international standards (such as ISO 19650) to streamline multi-party delivery.",
    iconName: "network",
    features: ["BIM Execution Plan (BEP)", "Common Data Environment setup", "Clash management & reviews", "ISO 19650 compliance"],
    workflowSteps: ["BEP Setup & Alignment", "CDE & Worksharing Init", "Regular Coordination Meetings", "As-Built Delivery"],
    category: "Coordination",
    completedProjects: "22+",
  },
  {
    title: "Interior Design & Space Planning",
    description: "Modern interior styling, custom furniture designs, ceiling decoration, and bespoke residential/commercial space revamping.",
    details: "We transform standard spaces into inspiring environments. Our interior division handles corporate workspace designs, retail outlets, residential flats, lighting design, acoustics, and full execution.",
    iconName: "interior",
    features: ["Bespoke furniture", "Lighting plans", "Acoustic panels", "Modern styling"],
    workflowSteps: ["Site Measurement", "Moodboards", "3D Mockups", "Material Selection"],
    category: "Interior",
    completedProjects: "35+",
  },
  {
    title: "Quantity Takeoff & Cost Estimation",
    description: "Advanced material takeoff and construction cost estimation from 2D drawings and 3D BIM models, ensuring accurate budget planning.",
    details: "We perform accurate rate analysis, material quantity takeoffs, and compile complete Bills of Quantities (BOQ) to keep project development financially transparent and on budget.",
    iconName: "settings",
    features: ["3D model-based takeoffs", "Detailed material breakdown", "Cost estimations & budget plans", "BOQ preparation"],
    workflowSteps: ["Drawing & Model Review", "Quantity Takeoff Extraction", "Rate Analysis & Estimating", "BOQ Generation & Reporting"],
    category: "Estimation",
    completedProjects: "40+",
  },
  {
    title: "Site Supervision & Quality Control",
    description: "On-site engineering supervision, safety auditing, and design compliance checking to ensure construction matches plans.",
    details: "Eliminate contractor errors by having our senior designers and structural engineers run routine checks, inspect reinforcement placements, verify materials, and issue approvals.",
    iconName: "construction",
    features: ["Routine checks", "Design compliance check", "Contractor work audit", "Checklist approvals"],
    workflowSteps: ["Site Visit Scheduling", "Checklist Inspection", "Correction Orders", "Final Sign-off"],
    category: "Supervision",
    completedProjects: "30+",
  },
  {
    title: "Structural Steel & Rebar Detailing",
    description: "Precise reinforcement and structural steel modeling and detailing, delivering exact shop drawings and cutting schedules.",
    details: "We work with structural engineers to provide rebar bending schedules, steel connection detailing, pre-fabrication shop drawings, and exact material breakdowns.",
    iconName: "beam",
    features: ["Rebar bending schedules", "Steel connection details", "Pre-fabrication shop drawings", "Material lists"],
    workflowSteps: ["Detailed Specifications Review", "3D Detailing Model Creation", "Shop Drawing Generation", "Fabricator Sign-off & Quality Audit"],
    category: "Detailing",
    completedProjects: "25+",
  },
  {
    title: "Custom Web & Full-Stack Development",
    subtitle: "MERN Stack & ASP.NET Enterprise Systems",
    description: "High-performance custom web applications built with modern architectures: Next.js/React, Node.js, Express, MongoDB (MERN) and enterprise backends with ASP.NET Core & C#.",
    details: "From client portals, SaaS dashboards, and eCommerce platforms to real-time collaboration tools. We deliver secure, scalable web solutions with REST/GraphQL APIs, clean architecture, and cloud deployment on Azure, AWS, or Docker.",
    iconName: "code",
    features: [
      "MERN Stack (React, Node, Express, Mongo)",
      "ASP.NET Core & C# Enterprise APIs",
      "Responsive Next.js & Tailwind/CSS",
      "Cloud Deployment & Docker CI/CD",
    ],
    workflowSteps: [
      "Requirement & Wireframing",
      "Architecture & DB Design",
      "Full-Stack Development",
      "Testing & Deployment",
    ],
    category: "Web & Software",
    completedProjects: "18+",
  },
  {
    title: "CMS Website Design & Development",
    subtitle: "WordPress & Webflow Digital Experiences",
    description: "Bespoke visual experiences built on WordPress and Webflow, engineered for lightning speed, SEO dominance, dynamic content management, and effortless client editing.",
    details: "We craft pixel-perfect corporate sites, portfolios, blogs, and conversion-optimized landing pages. Includes custom ACF/Elementor development for WordPress, responsive Webflow interactions, and technical on-page SEO.",
    iconName: "cms",
    features: [
      "Custom WordPress Themes & ACF",
      "Interactive Webflow CMS Websites",
      "Technical SEO & Speed Optimization",
      "Client-Friendly Visual Editor",
    ],
    workflowSteps: [
      "Figma UI/UX Mockup",
      "CMS Setup & Modeling",
      "Interactive Build",
      "SEO & Launch",
    ],
    category: "Web & Software",
    completedProjects: "24+",
  },
  {
    title: "Workflow Automation & Systems Integration",
    subtitle: "n8n Automation & API Integration",
    description: "End-to-end business workflow automation using n8n, connecting CRMs, databases, email services, webhooks, and AI models to eliminate repetitive tasks and streamline operations.",
    details: "We design self-hosted or cloud-based n8n automation pipelines, multi-step API integrations, customer notification bots (Telegram/WhatsApp/Slack), automated invoice processing, and AI webhook workflows.",
    iconName: "automation",
    features: [
      "Custom n8n Pipeline Workflows",
      "Multi-Service REST API Webhooks",
      "CRM & Payment Gateway Sync",
      "AI Agent & Chatbot Integrations",
    ],
    workflowSteps: [
      "Process Audit & Mapping",
      "n8n Workflow Engineering",
      "API & Webhook Testing",
      "Monitoring & Automation Rollout",
    ],
    category: "Web & Software",
    completedProjects: "15+",
  },
];

const partners = [
  {
    name: "Bangladesh Highways Authority",
    nameBn: "বাংলাদেশ হাইওয়ে কর্তৃপক্ষ",
    sector: "Govt Infrastructure",
    sectorBn: "সরকারি অবকাঠামো",
    logo: "/logo-transparent.png",
    icon: RiBuilding4Line,
  },
  {
    name: "Dhanmondi Developers",
    nameBn: "ধানমন্ডি ডেভেলপারস",
    sector: "Real Estate & Housing",
    sectorBn: "রিয়েল এস্টেট ও হাউজিং",
    logo: "/logo-transparent.png",
    icon: RiBuilding2Line,
  },
  {
    name: "Cumilla Trade Center",
    nameBn: "কুমিল্লা ট্রেড সেন্টার",
    sector: "Commercial Complex",
    sectorBn: "কমার্শিয়াল কমপ্লেক্স",
    logo: "/logo-transparent.png",
    icon: RiBuilding3Line,
  },
  {
    name: "Dhaka Urban Housing Co",
    nameBn: "ঢাকা আরবান হাউজিং",
    sector: "Urban Residential",
    sectorBn: "আর্বান রেসিডেন্সিয়াল",
    logo: "/logo-transparent.png",
    icon: RiHomeOfficeLine,
  },
  {
    name: "Apex Steel & Concrete",
    nameBn: "অ্যাপেক্স স্টিল অ্যান্ড কনক্রিট",
    sector: "Industrial Construction",
    sectorBn: "ইন্ডাস্ট্রিয়াল কনস্ট্রাকশন",
    logo: "/logo-transparent.png",
    icon: RiHammerLine,
  },
];

const clientFeedbacks = [
  {
    name: "Engr. Zahid Hasan",
    role: "Project Director, BHA",
    text: "Victory Design & Construction delivered our office expansion building ahead of schedule. Their technical precision, transparent reporting, and BNBC compliance were outstanding."
  },
  {
    name: "Mst. Rehana Akter",
    role: "Managing Director, Dhanmondi Devs",
    text: "We hired their interior design team for our flagship head office in Dhanmondi. The glassmorphic partitions, acoustic balance, and customized workspace layout exceeded our expectations!"
  },
  {
    name: "Mr. Kamal Uddin",
    role: "Commercial Landlord",
    text: "Their structural safety audit and consultancy saved us millions in retrofitting. Honest, professional, and extremely knowledgeable team."
  },
  {
    name: "Engr. Mahmudur Rahman",
    role: "Chief Structural Consultant, Padma Infra",
    text: "Their BIM coordination and ETABS modeling eliminated structural clashes on site, saving us weeks of rework. Remarkable engineering rigor."
  },
  {
    name: "Ar. Farzana Yasmin",
    role: "Principal Architect, Studio Linea",
    text: "Collaborating with VDCBD on multi-disciplinary MEP and architectural detailing gave us complete confidence in BNBC compliance."
  },
  {
    name: "Tariqul Alam",
    role: "Project Manager, Apex Infrastructure",
    text: "Accurate quantity takeoffs, transparent BOQ estimates, and exceptional Revit modeling delivered on time. Highly recommended for commercial builds."
  }
];

const studentFeedbacks = [
  {
    name: "Tanvir Islam",
    nameBn: "তানভীর ইসলাম",
    role: "Civil Engineer | Dhaka",
    roleBn: "সিভিল ইঞ্জিনিয়ার | ঢাকা",
    course: "Structural Design Course",
    courseBn: "স্ট্রাকচারাল ডিজাইন কোর্স",
    rating: 5,
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=240&auto=format&fit=crop",
    text: "VDCBD's courses are very well-structured and practical. The project-based learning approach helped me improve my skills and apply them in real projects. Highly recommended!",
    textBn: "VDCBD-এর কোর্সগুলো অত্যন্ত সুসংগঠিত এবং ব্যবহারিক। প্রজেক্ট-ভিত্তিক শিক্ষার মাধ্যম আমাকে দ্রুত দক্ষতা বৃদ্ধি করতে এবং বাস্তব প্রজেক্টে প্রয়োগ করতে সাহায্য করেছে। অত্যন্ত প্রশংসনীয়!",
  },
  {
    name: "Nadia Rahman",
    nameBn: "নদিয়া রহমান",
    role: "Architect | Chattogram",
    roleBn: "আর্কিটেক্ট | চট্টগ্রাম",
    course: "Architectural Modeling Course",
    courseBn: "আর্কিটেকচারাল মডেলিং কোর্স",
    rating: 5,
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=240&auto=format&fit=crop",
    text: "The video lessons, resources, and real-life project examples made learning so easy and enjoyable. I also loved the certificate verification system. VDCBD is setting a new standard for online engineering education in Bangladesh.",
    textBn: "ভিডিও লেসন, রিসোর্স এবং বাস্তব জীবনের প্রজেক্ট উদাহরণগুলো শেখাকে অত্যন্ত সহজ ও আনন্দদায়ক করেছে। সার্টিফিকেট ভেরিফিকেশন সিস্টেমটিও দারুণ। VDCBD বাংলাদেশে অনলাইন ইঞ্জিনিয়ারিং শিক্ষার এক নতুন মান তৈরি করছে।",
  },
  {
    name: "Rafiul Hasan",
    nameBn: "রাফিউল হাসান",
    role: "MEP Engineer | Sylhet",
    roleBn: "এমইপি ইঞ্জিনিয়ার | সিলেট",
    course: "MEP Coordination Course",
    courseBn: "এমইপি কোঅর্ডিনেশন কোর্স",
    rating: 5,
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=240&auto=format&fit=crop",
    text: "The seminar sessions and expert guidance are incredibly valuable. VDCBD brings together industry professionals and makes advanced engineering knowledge accessible for everyone in Bangladesh.",
    textBn: "সেমিনার সেশন এবং বিশেষজ্ঞদের দিকনির্দেশনা ছিল অত্যন্ত ফলপ্রসূ। VDCBD ইন্ডাস্ট্রি বিশেষজ্ঞদের একত্রিত করে বাংলাদেশে আধুনিক ইঞ্জিনিয়ারিং জ্ঞানকে সবার জন্য উন্মুক্ত করেছে।",
  },
];

function getServiceIcon(name?: string, className = "text-2xl") {
  switch (name) {
    case "beam":         return <RiBuilding2Line className={className} />;
    case "settings":     return <RiSettings4Line className={className} />;
    case "network":      return <RiShareLine className={className} />;
    case "architecture": return <RiBuildingLine className={className} />;
    case "interior":     return <RiPencilRulerLine className={className} />;
    case "construction": return <RiHammerLine className={className} />;
    case "code":         return <RiCodeSSlashLine className={className} />;
    case "cms":          return <RiLayoutMasonryLine className={className} />;
    case "automation":   return <RiRobotLine className={className} />;
    default:             return <RiCodeSSlashLine className={className} />;
  }
}

function getFeatureIcon(featureText: string, index: number) {
  const t = featureText.toLowerCase();
  if (t.includes("mern") || t.includes("react") || t.includes("frontend") || t.includes("next") || t.includes("2d") || t.includes("floor") || t.includes("ui") || t.includes("screen") || t.includes("space planning")) {
    return <RiComputerLine className="text-base text-primary" />;
  }
  if (t.includes("cloud") || t.includes("docker") || t.includes("deploy") || t.includes("azure") || t.includes("aws") || t.includes("hosting") || t.includes("cde") || t.includes("common data")) {
    return <RiCloudLine className="text-base text-primary" />;
  }
  if (t.includes("api") || t.includes("asp.net") || t.includes("c#") || t.includes("backend") || t.includes("database") || t.includes("etabs") || t.includes("analysis") || t.includes("setting") || t.includes("routing") || t.includes("plumbing") || t.includes("boq") || t.includes("rate analysis")) {
    return <RiSettings4Line className="text-base text-primary" />;
  }
  if (t.includes("spark") || t.includes("seo") || t.includes("interactive") || t.includes("3d") || t.includes("render") || t.includes("modern") || t.includes("bespoke") || t.includes("lighting") || t.includes("styling") || t.includes("visual")) {
    return <RiSparklingLine className="text-base text-primary" />;
  }
  if (t.includes("code") || t.includes("custom") || t.includes("workflow") || t.includes("pipeline") || t.includes("webhook") || t.includes("n8n")) {
    return <RiCodeSSlashLine className="text-base text-primary" />;
  }
  switch (index % 4) {
    case 0: return <RiComputerLine className="text-base text-primary" />;
    case 1: return <RiSettings4Line className="text-base text-primary" />;
    case 2: return <RiSparklingLine className="text-base text-primary" />;
    case 3: return <RiCloudLine className="text-base text-primary" />;
    default: return <RiCheckboxCircleLine className="text-base text-primary" />;
  }
}

export default function HomePage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const [currentBanner, setCurrentBanner] = useState(0);
  const [selectedService, setSelectedService] = useState<ServiceType | null>(null);
  const [selectedServiceCategory, setSelectedServiceCategory] = useState<string>("all");
  const [clientFeedbackIdx, setClientFeedbackIdx] = useState(0);
  const [studentFeedbackIdx, setStudentFeedbackIdx] = useState(0);
  const [statSlideIdx, setStatSlideIdx] = useState(0);
  const statTouchStartX = useRef<number | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setStatSlideIdx((prev) => (prev + 1) % stats.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleStatTouchStart = (e: React.TouchEvent) => {
    statTouchStartX.current = e.touches[0].clientX;
  };
  const handleStatTouchEnd = (e: React.TouchEvent) => {
    if (statTouchStartX.current === null) return;
    const diff = e.changedTouches[0].clientX - statTouchStartX.current;
    if (diff > 40) {
      setStatSlideIdx((prev) => (prev - 1 + stats.length) % stats.length);
    } else if (diff < -40) {
      setStatSlideIdx((prev) => (prev + 1) % stats.length);
    }
    statTouchStartX.current = null;
  };
  const { t, language } = useTranslation();

  const getTranslatedClientFeedback = (feedback: (typeof clientFeedbacks)[0] | { name: string; role: string; text: string }, key: "name" | "role" | "text") => {
    if (!feedback) return "";
    if (language === "bn") {
      const idx = clientFeedbacks.findIndex(f => f.name === feedback.name);
      if (idx !== -1) {
        switch (idx) {
          case 0:
            if (key === "name") return "ইঞ্জি. জাহিদ হাসান";
            if (key === "role") return "প্রজেক্ট ডিরেক্টর, বিএইচএ";
            return "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন আমাদের অফিস ভবনের সম্প্রসারণের কাজ সময়ের আগেই বুঝিয়ে দিয়েছে। তাদের কারিগরি নির্ভুলতা, স্বচ্ছ রিপোর্টিং এবং বিএনবিসি কমপ্লায়েন্স অসাধারণ ছিল।";
          case 1:
            if (key === "name") return "মোসাঃ রেহানা আক্তার";
            if (key === "role") return "ম্যানেজিং ডিরেক্টর, ধানমন্ডি দেবস";
            return "ধানমন্ডিতে আমাদের ফ্ল্যাগশিপ হেড অফিসের ইন্টেরিয়র ডিজাইনের জন্য আমরা তাদের নিয়োজিত করি। তাদের গ্লাস মরফিক পার্টিশন, অ্যাকোস্টিক ব্যালেন্স এবং কাস্টমাইজড লেআউট আমাদের প্রত্যাশাকেও ছাড়িয়ে গেছে!";
          case 2:
            if (key === "name") return "জনাব কামাল উদ্দিন";
            if (key === "role") return "বাণিজ্যিক ভবন মালিক";
            return "তাদের স্ট্রাকচারাল সেফটি অডিট ও পরামর্শ আমাদের রেট্রোফিটিংয়ের লাখ লাখ টাকা বাঁচিয়েছে। খুবই সৎ, পেশাদার এবং অত্যন্ত জ্ঞানী দল।";
          case 3:
            if (key === "name") return "ইঞ্জি. মাহমুদুর রহমান";
            if (key === "role") return "প্রধান কাঠামোগত পরামর্শক, পদ্মা ইনফ্রা";
            return "তাদের বিআইএম কোঅর্ডিনেশন এবং ইটিএবিএস মডেলিং সাইটে কাঠামোগত সমস্যা দূর করেছে এবং সপ্তাহের পর সপ্তাহ কাজ বাঁচিয়েছে। অসাধারণ প্রকৌশল দক্ষতা।";
          case 4:
            if (key === "name") return "আর্কিটেক্ট ফারজানা ইয়াসমিন";
            if (key === "role") return "প্রধান স্থপতি, স্টুডিও লিনিয়া";
            return "মাল্টি-ডিসিপ্লিনারি এমইপি এবং আর্কিটেকচারাল ডিটেইলিংয়ে VDCBD-এর সাথে কাজ করা আমাদের বিএনবিসি কমপ্লায়েন্স নিশ্চিত করেছে।";
          case 5:
            if (key === "name") return "তারিকুল আলম";
            if (key === "role") return "প্রজেক্ট ম্যানেজার, অ্যাপেক্স ইনফ্রাস্ট্রাকচার";
            return "সঠিক কোয়ান্টিটি টেকঅফ, স্বচ্ছ বিওকিউ এস্টিমেট এবং সময়মত রেভিট মডেলিং ডেলিভারি। বাণিজ্যিক নির্মাণের জন্য অত্যন্ত নির্ভরযোগ্য।";
        }
      }
    }
    return feedback[key];
  };

  const getTranslatedStudentFeedback = (
    feedback: typeof displayStudentFeedbacks[0],
    key: "name" | "role" | "text" | "course"
  ) => {
    if (!feedback) return "";
    if (language === "bn") {
      const idx = studentFeedbacks.findIndex((f) => f.name === feedback.name);
      if (idx !== -1) {
        switch (idx) {
          case 0:
            if (key === "name") return "তানভীর ইসলাম";
            if (key === "role") return "সিভিল ইঞ্জিনিয়ার | ঢাকা";
            if (key === "course") return "স্ট্রাকচারাল ডিজাইন কোর্স";
            return "VDCBD-এর কোর্সগুলো অত্যন্ত সুসংগঠিত এবং ব্যবহারিক। প্রজেক্ট-ভিত্তিক শিক্ষার মাধ্যম আমাকে দ্রুত দক্ষতা বৃদ্ধি করতে এবং বাস্তব প্রজেক্টে প্রয়োগ করতে সাহায্য করেছে। অত্যন্ত প্রশংসনীয়!";
          case 1:
            if (key === "name") return "নদিয়া রহমান";
            if (key === "role") return "আর্কিটেক্ট | চট্টগ্রাম";
            if (key === "course") return "আর্কিটেকচারাল মডেলিং কোর্স";
            return "ভিডিও লেসন, রিসোর্স এবং বাস্তব জীবনের প্রজেক্ট উদাহরণগুলো শেখাকে অত্যন্ত সহজ ও আনন্দদায়ক করেছে। সার্টিফিকেট ভেরিফিকেশন সিস্টেমটিও দারুণ। VDCBD বাংলাদেশে অনলাইন ইঞ্জিনিয়ারিং শিক্ষার এক নতুন মান তৈরি করছে।";
          case 2:
            if (key === "name") return "রাফিউল হাসান";
            if (key === "role") return "এমইপি ইঞ্জিনিয়ার | সিলেট";
            if (key === "course") return "এমইপি কোঅর্ডিনেশন কোর্স";
            return "সেমিনার সেশন এবং বিশেষজ্ঞদের দিকনির্দেশনা ছিল অত্যন্ত ফলপ্রসূ। VDCBD ইন্ডাস্ট্রি বিশেষজ্ঞদের একত্রিত করে বাংলাদেশে আধুনিক ইঞ্জিনিয়ারিং জ্ঞানকে সবার জন্য উন্মুক্ত করেছে।";
        }
      }
    }
    return (feedback as Record<string, any>)[key] || "";
  };

  const getBannerTitle = (title: string, index: number) => {
    if (language === "bn") {
      switch (index) {
        case 0: return "বিল্ডিং ও ইঞ্জিনিয়ারিংয়ের শিল্পে পারদর্শী হোন";
        case 1: return "আর্কিটেকচারাল এক্সেলেন্স ও নির্ভরযোগ্যতা প্রদান";
        case 2: return "টেকসই স্ট্রাকচারাল ইঞ্জিনিয়ারিং সমাধান";
        case 3: return "VDCBD প্রফেশনাল ইঞ্জিনিয়ারিং একাডেমি";
        default: return title;
      }
    }
    return title;
  };

  const getBannerSubtitle = (subtitle: string, index: number) => {
    if (language === "bn") {
      switch (index) {
        case 0: return "AutoCAD, Revit, ETABS এবং সাইট ইঞ্জিনিয়ারিংয়ের ওপর বিশেষজ্ঞ-নেতৃত্বাধীন কোর্সসমূহ।";
        case 1: return "Victory Design & Construction বাংলাদেশে ব্যাপক স্ট্রাকচারাল, আর্কিটেকচারাল এবং ইন্টেরিয়র সমাধান দিয়ে থাকে।";
        case 2: return "প্রাথমিক কনসেপ্ট স্কেচ থেকে শুরু করে প্রজেক্ট সম্পন্ন করা পর্যন্ত আমাদের নিবেদিত দল স্বচ্ছতার সাথে কাজ করে।";
        case 3: return "আধুনিক CAD/BIM প্রযুক্তিতে ইন্ডাস্ট্রি-স্বীকৃত সার্টিফিকেশনের মাধ্যমে আপনার ক্যারিয়ারকে এগিয়ে নিন।";
        default: return subtitle;
      }
    }
    return subtitle;
  };

  const toBengaliNumerals = (str: string | number) =>
    String(str).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[parseInt(d, 10)]);

  const getServiceCompletedCount = (service: ServiceType) => {
    if (service.completedProjects) {
      return String(service.completedProjects).replace(/[^0-9+]/g, "") || "20+";
    }
    const match = services.find(
      (s) => s.title?.toLowerCase() === service.title?.toLowerCase()
    );
    if (match?.completedProjects) {
      return String(match.completedProjects).replace(/[^0-9+]/g, "") || "20+";
    }
    const title = (service.title || "").toLowerCase();
    if (title.includes("architectural") || title.includes("revit")) return "45+";
    if (title.includes("structural") && title.includes("engineering")) return "38+";
    if (title.includes("mep")) return "28+";
    if (title.includes("bim")) return "22+";
    if (title.includes("interior")) return "35+";
    if (title.includes("quantity") || title.includes("takeoff") || title.includes("estimation")) return "40+";
    if (title.includes("supervision")) return "30+";
    if (title.includes("steel") || title.includes("rebar") || title.includes("detailing")) return "25+";
    if (title.includes("full-stack") || title.includes("custom web")) return "18+";
    if (title.includes("cms") || title.includes("wordpress") || title.includes("webflow")) return "24+";
    if (title.includes("automation") || title.includes("n8n")) return "15+";
    return "20+";
  };

  const getTranslatedStatLabel = (label: string) => {
    if (language === "bn") {
      switch (label) {
        case "Completed Projects": return "সম্পন্ন প্রজেক্টস";
        case "Running Projects": return "চলমান প্রজেক্টস";
        case "Students Trained": return "প্রশিক্ষিত শিক্ষার্থী";
        case "Professional Instructors": return "পেশাদার প্রশিক্ষক";
        case "Technical Courses": return "কারিগরি কোর্সসমূহ";
        default: return label;
      }
    }
    return label;
  };

  const getTranslatedService = (service: ServiceType, key: "title" | "description" | "details") => {
    if (language === "bn") {
      const idx = services.findIndex(s => s.title === service.title);
      switch (idx) {
        case 0:
          if (key === "title") return "আর্কিটেকচারাল ডিজাইন ও রেভিট মডেলিং";
          if (key === "description") return "আধুনিক স্পেস প্ল্যানিং, ২ডি/৩ডি ভিজ্যুয়ালাইজেশন এবং বিএনবিসি-কমপ্লায়েন্ট রেভিট মডেলিং সেবা।";
          return "আমাদের আর্কিটেকচারাল লেআউট প্রাকৃতিক আলো, দক্ষ জোনিং এবং টেকসই সামগ্রীকে অগ্রাধিকার দেয়। আমরা কনসেপ্ট ডিজাইন থেকে শুরু করে ফাইনাল ড্রয়িং পর্যন্ত সব সেবা প্রদান করি।";
        case 1:
          if (key === "title") return "স্ট্রাকচারাল ইঞ্জিনিয়ারিং ও অ্যানালাইসিস";
          if (key === "description") return "বিস্তারিত নিরাপত্তা বিশ্লেষণ, বিএনবিসি-কমপ্লায়েন্ট স্ট্রাকচারাল ডিজাইন এবং নির্ভুল ইটিএবিএস মডেলিং।";
          return "ইটিএবিএস, সেফ এবং রেভিটের মতো অত্যাধুনিক সফটওয়্যার ব্যবহার করে আমরা সিসমিক লোড, বায়ু প্রতিরোধ ক্ষমতা এবং সাশ্রয়ী রিইনফোর্সমেন্ট হিসাব করে ডিজাইন প্রদান করি।";
        case 2:
          if (key === "title") return "এমইপি কোঅর্ডিনেশন ও রাউটিং";
          if (key === "description") return "রেভিট ব্যবহার করে মেকানিক্যাল ডাক্ট, ইলেকট্রিক্যাল কন্ডুইট এবং প্লাম্বিং নেটওয়ার্কের সঙ্ঘাতহীন রাউটিং।";
          return "ডিজাইন ত্রুটি এড়াতে আমরা নেভিসওয়ার্কস ক্ল্যাশ রিপোর্ট এবং রাউটিং অপটিমাইজেশন তৈরি করি, যা নির্মাণ ব্যয় এবং অতিরিক্ত কাজের সময় কমায়।";
        case 3:
          if (key === "title") return "বিআইএম ম্যানেজমেন্ট ও কোঅর্ডিনেশন";
          if (key === "description") return "বিআইএম এক্সিকিউশন প্ল্যান (BEP), কমন ডাটা এনভায়রনমেন্ট (CDE) এবং প্রজেক্ট ফাইল ম্যানেজমেন্ট।";
          return "আমরা একাধিক পক্ষের ডিজাইন মডেল সমন্বয়, সাপ্তাহিক কোঅর্ডিনেশন মিটিং এবং আন্তর্জাতিক আইএসও ১৯৬৫০ স্ট্যান্ডার্ড অনুযায়ী প্রজেক্ট পরিচালনা করি।";
        case 4:
          if (key === "title") return "ইন্টেরিয়র ডিজাইন ও স্পেস প্ল্যানিং";
          if (key === "description") return "আধুনিক স্টাইলিং, কাস্টম ফার্নিচার ডিজাইন, সিলিং ডেকোরেশন এবং আবাসিক ও বাণিজ্যিক ইন্টেরিয়র সমাধান।";
          return "আমরা যেকোনো সাধারণ স্পেসকে আকর্ষণীয় করে তুলি। কর্পোরেট অফিস ডিজাইন, রিটেইল আউটলেট, আবাসিক ফ্ল্যাট এবং পূর্ণাঙ্গ বাস্তবায়নের কাজ পরিচালনা করি।";
        case 5:
          if (key === "title") return "কোয়ান্টিটি টেকঅফ ও কস্ট এস্টিমেশন";
          if (key === "description") return "২ডি ড্রয়িং এবং ৩ডি বিআইএম মডেল থেকে সঠিক ম্যাটেরিয়াল হিসাব ও নির্মাণ বাজেট প্রিপারেশন।";
          return "নির্ভুল রেট অ্যানালাইসিস, ম্যাটেরিয়াল পরিমাপ এবং পূর্ণাঙ্গ বিল অফ কোয়ান্টিটি (BOQ) তৈরির মাধ্যমে প্রজেক্টের আর্থিক স্বচ্ছতা বজায় রাখি।";
        case 6:
          if (key === "title") return "সাইট সুপারভিশন ও কোয়ালিটি কন্ট্রোল";
          if (key === "description") return "অভিজ্ঞ প্রকৌশলী দ্বারা অন-সাইট নির্মাণ পরিদর্শন, নিরাপত্তা পরীক্ষা এবং ড্রয়িং কমপ্লায়েন্স নিশ্চিতকরণ।";
          return "সাইটের বিভিন্ন ধাপে কাজ পরিদর্শন করে ঢালাইয়ের পূর্বে রেইনফোর্সমেন্ট ড্রয়িং অনুযায়ী বসানো হয়েছে কি না তা চেক লিস্ট অনুযায়ী নিবিড়ভাবে পরীক্ষা করা হয়।";
        case 7:
          if (key === "title") return "স্টিল স্ট্রাকচার ও রিশেপ রিবার ডিটেইলিং";
          if (key === "description") return "নির্ভুল রেইনফোর্সমেন্ট ও স্টিল কানেকশন মডেলিং এবং রেডি-টু-ফ্যাব্রিকেট শপ ড্রয়িং ডেলিভারি।";
          return "আমরা সঠিক রিবের বেন্ডিং শিডিউল (BBS), স্টিল জয়েন্ট কানেকশন ডিজাইন এবং মালামাল ফ্যাব্রিকেশনের জন্য নিখুঁত ওয়ার্কিং ড্রয়িং তৈরি করে থাকি।";
        case 8:
          if (key === "title") return "কাস্টম ওয়েব ডিজাইন ও ফুল-স্ট্যাক ডেভেলপমেন্ট";
          if (key === "description") return "মার্ন স্ট্যাক (MERN) এবং এএসপি ডটনেট কোর (ASP.NET Core) ব্যবহার করে হাই-পারফরম্যান্স কাস্টম ওয়েব অ্যাপ্লিকেশন ও এন্টারপ্রাইজ ব্যাকএন্ড সলিউশন।";
          return "কাস্টমার পোর্টাল, SaaS ড্যাশবোর্ড এবং ই-কমার্স প্ল্যাটফর্ম থেকে রিয়েল-টাইম টুলস। আমরা REST API, ক্লিন আর্কিটেকচার এবং ক্লাউড ডিপ্লয়মেন্টের মাধ্যমে সুরক্ষিত ও স্কেলযোগ্য ওয়েব সমাধান প্রদান করি।";
        case 9:
          if (key === "title") return "সিএমএস ওয়েবসাইট ডিজাইন ও ডেভেলপমেন্ট";
          if (key === "description") return "ওয়ার্ডপ্রেস (WordPress) এবং ওয়েবফ্লো (Webflow) দিয়ে আধুনিক, দ্রুতগতির, এসইও-বান্ধব এবং সহজে ম্যানেজযোগ্য ডায়নামিক ওয়েবসাইট নির্মাণ।";
          return "কর্পোরেট সাইট, পোর্টফোলিও এবং কনভার্সন-বান্ধব ল্যান্ডিং পেজ। কাস্টম ওয়ার্ডপ্রেস থিম, ওয়েবফ্লো ইন্টারঅ্যাকশন এবং টেকনিক্যাল অন-পেজ এসইও সহ ক্লায়েন্ট-বান্ধব ম্যানেজমেন্ট সুবিধা।";
        case 10:
          if (key === "title") return "ওয়ার্কফ্লো অটোমেশন ও সিস্টেমস ইন্টিগ্রেশন";
          if (key === "description") return "n8n এবং এআই ওয়েবহুক ব্যবহার করে সম্পূর্ণ বিজনেস প্রসেস অটোমেশন, সিআরএম, ডাটাবেস ও এপিআই পাইপলাইন কানেক্টিভিটি।";
          return "আমরা সেলফ-হোস্টেড ও ক্লাউড n8n অটোমেশন পাইপলাইন, মাল্টি-স্টেপ এপিআই ইন্টিগ্রেশন, কাস্টমার নোটিফিকেশন বট এবং অটোমেটেড ডাটা প্রসেসিং সলিউশন প্রদান করি।";
      }
    }
    if (key === "details") {
      return service.details || (service.features ? service.features.join(" · ") : "");
    }
    return service[key] || "";
  };

  const getTranslatedCategory = (category: string, lang: string) => {
    if (lang !== "bn") return category;
    const c = category.toLowerCase();
    if (c.includes("web") || c.includes("software")) return "ওয়েব ও সফটওয়্যার";
    if (c.includes("structur")) return "স্ট্রাকচারাল";
    if (c.includes("design")) return "ডিজাইন";
    if (c.includes("interior")) return "ইন্টেরিয়র";
    if (c.includes("mep")) return "এমইপি";
    if (c.includes("coordinat") || c.includes("bim")) return "বিআইএম";
    if (c.includes("estimat")) return "এস্টিমেশন";
    if (c.includes("supervis")) return "সুপারভিশন";
    if (c.includes("detail")) return "ডিটেইলিং";
    return category;
  };

  const slides = [
    {
      badge: "VDCBD Consultancy & Academy",
      title: "Master The Art of Building & Engineering",
      subtitle: "Expert-led courses in AutoCAD, Revit, ETABS, and Site Engineering. Learn at your own pace and earn a verified professional certificate.",
      cta: "Explore Courses",
      link: "/courses",
      bgGradient: "from-primary/20 via-secondary/10 to-transparent",
    },
    {
      badge: "Victory Design & Construction",
      title: "Delivering Architectural Excellence & Trust",
      subtitle: "Victory Design & Construction provides comprehensive structural, architectural, and interior solutions across Bangladesh.",
      cta: "View Our Portfolio",
      link: "/projects",
      bgGradient: "from-secondary/15 via-primary/15 to-transparent",
    },
    {
      badge: "Innovative Civil & Design Solutions",
      title: "Sustainable Structural Engineering Solutions",
      subtitle: "From initial concept sketches to project completion, our team of dedicated engineers delivers quality with transparency.",
      cta: "Get Consultation",
      link: "/contact",
      bgGradient: "from-primary/25 via-secondary/10 to-transparent",
    },
    {
      badge: "VDCBD Professional Academy",
      title: "Advance Your Career with BIM & CAD Tech",
      subtitle: "Gain practical skills in Revit, AutoCAD, and Structural Analysis from seasoned industry experts.",
      cta: "Browse Curriculum",
      link: "/courses",
      bgGradient: "from-primary/30 via-secondary/15 to-transparent",
    }
  ];

  const banners = [
    {
      image: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1600&auto=format&fit=crop&q=85",
      title: "Master The Art of Building & Engineering",
      subtitle:
        "Expert-led courses in AutoCAD, Revit, ETABS, and Site Engineering.",
    },
    {
      image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1600&auto=format&fit=crop&q=85",
      title: "Delivering Architectural Excellence",
      subtitle:
        "Professional structural, architectural, and interior solutions.",
    },
    {
      image: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1600&auto=format&fit=crop&q=85",
      title: "Sustainable Structural Engineering",
      subtitle:
        "From concepts to completion with precision and transparency.",
    },
    {
      image: "https://images.unsplash.com/photo-1531538606174-0f90ff5dce83?w=1600&auto=format&fit=crop&q=85",
      title: "VDCBD Professional Engineering Academy",
      subtitle:
        "Advance your career with industry-recognized certifications in modern CAD/BIM technologies.",
    },
  ];

  const { data: coursesData } = useQuery({
    queryKey: ["courses"],
    queryFn: () => courseService.getAll(true),
  });

  const { data: projectsData } = useQuery({
    queryKey: ["projects"],
    queryFn: () => projectService.getAll(true),
  });

  const { data: feedbacksData } = useQuery({
    queryKey: ["all-feedbacks"],
    queryFn: () => courseService.getPublicFeedbacksAll(),
  });

  const { data: servicesData } = useQuery({
    queryKey: ["services"],
    queryFn: () => serviceService.getAll(true),
  });

  const { data: corporatePartnersData } = useQuery({
    queryKey: ["partners", "corporate"],
    queryFn: () => partnerService.getAll("Corporate", true),
  });

  const courses: CourseResponseDto[] = coursesData?.data?.slice(0, 3) ?? [];
  const dbFeedbacks = feedbacksData?.data ?? [];
  const dbProjects = projectsData?.data ?? [];
  const corporatePartners: PartnerResponseDto[] = corporatePartnersData?.data ?? [];

  const featuredProjects = dbProjects.filter(p => p.isFeaturedReview && p.clientReview && p.clientReview.trim().length > 0);
  const sourceProjects = featuredProjects.length > 0 ? featuredProjects.slice(0, 6) : dbProjects.filter(p => p.clientReview && p.clientReview.trim().length > 0).slice(0, 6);

  const dbProjectFeedbacks = sourceProjects
    .map((p) => ({
      name: p.clientReviewerName || p.clientName || "Valued Client",
      role: p.clientName ? `${p.title} • ${p.clientName}` : p.title,
      text: p.clientReview!,
    }));

  const displayClientFeedbacks = dbProjectFeedbacks;

  const apiServices = servicesData?.data ?? [];
  const displayServices = apiServices;

  const serviceCategories = [
    { id: "all", labelEn: "All Capabilities", labelBn: "সব সেবা" },
    { id: "structural", labelEn: "Civil & Structural", labelBn: "সিভিল ও স্ট্রাকচারাল" },
    { id: "interior", labelEn: "Interior Architecture", labelBn: "ইন্টেরিয়র আর্কিটেকচার" },
    { id: "management", labelEn: "BIM & Project Management", labelBn: "বিআইএম ও প্রজেক্ট ম্যানেজমেন্ট" },
    { id: "web", labelEn: "Web Design & Development", labelBn: "ওয়েব ডিজাইন ও ডেভেলপমেন্ট" },
  ];

  const filteredServices = displayServices.filter((service: ServiceType) => {
    if (selectedServiceCategory === "all") return true;
    const cat = (service.category || "").toLowerCase();
    const title = (service.title || "").toLowerCase();
    if (selectedServiceCategory === "web") {
      return (
        cat.includes("web") ||
        cat.includes("software") ||
        service.iconName === "code" ||
        service.iconName === "cms" ||
        service.iconName === "automation" ||
        title.includes("web") ||
        title.includes("cms") ||
        title.includes("automation") ||
        title.includes("mern") ||
        title.includes("dotnet") ||
        title.includes("wordpress") ||
        title.includes("webflow") ||
        title.includes("n8n")
      );
    }
    if (selectedServiceCategory === "structural") {
      return (
        cat.includes("structur") ||
        cat.includes("detail") ||
        cat.includes("supervis") ||
        cat.includes("estimat") ||
        title.includes("structural") ||
        title.includes("steel") ||
        title.includes("rebar") ||
        title.includes("supervision") ||
        title.includes("takeoff")
      );
    }
    if (selectedServiceCategory === "interior") {
      return (
        cat.includes("interior") ||
        cat.includes("design") ||
        title.includes("interior") ||
        title.includes("architectural")
      );
    }
    if (selectedServiceCategory === "management") {
      return (
        cat.includes("coordinat") ||
        cat.includes("mep") ||
        cat.includes("bim") ||
        title.includes("bim") ||
        title.includes("mep")
      );
    }
    return true;
  });

  const displayStudentFeedbacks = dbFeedbacks.map((f) => ({
    name: f.userFullName || "Student",
    role: f.courseTitle ? `Student | ${f.courseTitle}` : "Student",
    course: f.courseTitle || "",
    rating: f.rating || 5,
    avatar: (f as any).userAvatar || undefined,
    text: f.comment,
  }));

  // Auto-rotate Hero Slide
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentBanner((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  // GSAP Animations
  useGSAP(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    // Entry Animations for Hero Slides
    gsap.from(".hero-text-anim", {
      y: 35,
      opacity: 0,
      duration: 0.9,
      stagger: 0.15,
      ease: "power3.out",
    });

    // Scroll-based reveals for stats cards
    gsap.from(".stat-card-anim", {
      opacity: 0,
      y: 20,
      duration: 0.6,
      stagger: 0.1,
      ease: "back.out(1.2)",
      scrollTrigger: {
        trigger: ".stat-card-trigger",
        start: "top 85%",
        toggleActions: "play none none none"
      }
    });

  }, { scope: containerRef });



  return (
    <div ref={containerRef} className="flex flex-col min-h-screen text-foreground bg-background">
      <Navbar />
      <main className="flex-1 pt-16">
        {/* HERO — surface-0: pure page bg, full bleed */}
        <section className="section section-surface-0 !pt-8 lg:!pt-14 !pb-8 sm:!pb-12 lg:!pb-16">
          <div className="section-inner">

            <div className="relative overflow-hidden rounded-[32px] border border-border shadow-xl bg-card h-[340px] xs:h-[350px] sm:h-[420px] lg:h-[560px]">

              {banners.map((banner, index) => (
                <div
                  key={index}
                  className={`absolute inset-0 transition-opacity duration-700 ${
                    currentBanner === index
                      ? "opacity-100"
                      : "opacity-0 pointer-events-none"
                  }`}
                >
                  <img
                    src={banner.image}
                    alt={banner.title}
                    className="absolute inset-0 w-full h-full object-cover scale-100"
                  />

                  <div className="absolute inset-0 bg-black/45" />

                  <div className="hero-content relative z-10 h-full flex items-center px-6 sm:px-16">
                    <div className="max-w-2xl text-white space-y-3 sm:space-y-5">
                      <span className="inline-flex px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-xs font-mono font-semibold uppercase tracking-wider hero-text-anim">
                        {language === "en" ? "VDCBD Consultancy & Academy" : "ভিডিসিবিডি কনসালটেন্সি ও একাডেমি"}
                      </span>

                      <h1 className="text-2xl xs:text-3xl sm:text-4xl lg:text-5xl font-heading font-bold leading-tight tracking-tight hero-text-anim text-white text-balance">
                        {getBannerTitle(banner.title, index)}
                      </h1>

                      <div className="text-sm sm:text-base lg:text-lg text-white/90 leading-relaxed max-w-xl hero-text-anim font-sans text-pretty">
                        {index === 1 ? (
                          <CmsContent
                            identifier="home-hero-subtitle"
                            fallback={getBannerSubtitle(banner.subtitle, index)}
                            as="span"
                          />
                        ) : (
                          getBannerSubtitle(banner.subtitle, index)
                        )}
                      </div>

                      <div className="flex gap-2 sm:gap-3 pt-1 sm:pt-2 hero-text-anim">
                        <Link
                          href="/courses"
                          className="inline-flex items-center gap-1.5 sm:gap-2 px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-xs sm:text-sm font-heading font-semibold transition-all hover:opacity-95 active:scale-[0.98] shadow-md"
                        >
                          {language === "en" ? "Explore Curriculum" : "কারিকুলাম এক্সপ্লোর করুন"}
                          <RiArrowRightLine className="text-sm" />
                        </Link>

                        <Link
                          href="/contact"
                          className="inline-flex items-center gap-1.5 sm:gap-2 px-5 py-2.5 rounded-full border border-white/25 bg-white/10 backdrop-blur-md text-white text-xs sm:text-sm font-heading font-semibold transition-all hover:bg-white/20 active:scale-[0.98]"
                        >
                          {language === "en" ? "Contact Us" : "যোগাযোগ করুন"}
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* arrows */}
              <button
                onClick={() =>
                  setCurrentBanner(
                    (prev) =>
                      (prev - 1 + banners.length) % banners.length
                  )
                }
                className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/25 backdrop-blur-md border border-white/10 items-center justify-center text-white hover:bg-black/40 transition-all"
              >
                <RiArrowLeftLine className="text-xl" />
              </button>

              <button
                onClick={() =>
                  setCurrentBanner(
                    (prev) => (prev + 1) % banners.length
                  )
                }
                className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/25 backdrop-blur-md border border-white/10 items-center justify-center text-white hover:bg-black/40 transition-all"
              >
                <RiArrowRightLine className="text-xl" />
              </button>

              {/* dots */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2">
                {banners.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentBanner(i)}
                    className={`transition-all duration-300 rounded-full ${
                      currentBanner === i
                        ? "w-8 h-2 bg-white"
                        : "w-2 h-2 bg-white/40 hover:bg-white/70"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Stats Section ─────────────────────────────────────────────────── */}
        <section ref={statsRef} className="section section-surface-1 !py-10 sm:!py-12 stat-card-trigger">
          <div className="section-inner">
            {/* Desktop View: Full 5-column grid (lg:grid lg:grid-cols-5) */}
            <div className="hidden lg:grid lg:grid-cols-5 gap-4">
              {stats.map(({ label, value, icon: Icon }) => (
                <div
                  key={label}
                  className="technical-card stat-card stat-card-anim flex flex-col items-center text-center p-5 lg:p-6 rounded-xl"
                >
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                    <Icon className="text-primary text-xl sm:text-2xl" />
                  </div>
                  <div className="text-xl sm:text-2xl lg:text-3xl font-heading font-bold text-heading tabular-nums">
                    <AnimatedCounter value={value} />
                  </div>
                  <div className="text-[11px] sm:text-xs lg:text-sm font-sans font-medium text-muted-foreground mt-1 leading-tight">
                    {getTranslatedStatLabel(label)}
                  </div>
                </div>
              ))}
            </div>

            {/* Mobile & Tablet Slider View (< 1024px) */}
            <div
              className="block lg:hidden relative px-6 sm:px-10"
              onTouchStart={handleStatTouchStart}
              onTouchEnd={handleStatTouchEnd}
            >
              {/* Previous Arrow */}
              <button
                type="button"
                onClick={() => setStatSlideIdx((prev) => (prev - 1 + stats.length) % stats.length)}
                aria-label="Previous stat"
                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-card border border-border shadow-sm hover:bg-muted flex items-center justify-center text-foreground transition-all cursor-pointer"
              >
                <RiArrowLeftSLine className="text-lg sm:text-xl" />
              </button>

              {/* Next Arrow */}
              <button
                type="button"
                onClick={() => setStatSlideIdx((prev) => (prev + 1) % stats.length)}
                aria-label="Next stat"
                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-card border border-border shadow-sm hover:bg-muted flex items-center justify-center text-foreground transition-all cursor-pointer"
              >
                <RiArrowRightSLine className="text-lg sm:text-xl" />
              </button>

              {/* Slider Cards: 2 cards on mobile (< 640px), 3 cards on tablet (sm:grid-cols-3) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 items-stretch">
                {[0, 1, 2].map((offset) => {
                  const idx = (statSlideIdx + offset) % stats.length;
                  const item = stats[idx];
                  if (!item) return null;
                  const { label, value, icon: Icon } = item;

                  return (
                    <div
                      key={label}
                      className={`technical-card stat-card flex flex-col items-center text-center p-4 sm:p-5 rounded-xl transition-all duration-300 ${
                        offset === 2 ? "hidden sm:flex" : "flex"
                      }`}
                    >
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-2.5">
                        <Icon className="text-primary text-lg sm:text-xl" />
                      </div>
                      <div className="text-lg sm:text-xl md:text-2xl font-heading font-bold text-heading tabular-nums">
                        <AnimatedCounter value={value} />
                      </div>
                      <div className="text-[11px] sm:text-xs font-sans font-medium text-muted-foreground mt-1 leading-tight">
                        {getTranslatedStatLabel(label)}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination Dots */}
              <div className="flex items-center justify-center gap-1.5 pt-4">
                {stats.map((_, dotIdx) => {
                  const isActive = statSlideIdx === dotIdx;
                  return (
                    <button
                      key={dotIdx}
                      type="button"
                      onClick={() => setStatSlideIdx(dotIdx)}
                      aria-label={`Jump to stat ${dotIdx + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        isActive
                          ? "w-5 bg-primary shadow-xs"
                          : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ── Free / Paid Seminars Schedule ─────────────────────────────────── */}
        <SeminarsSection />

        {/* ── Featured Services ─────────────────────────────────────────────── */}
        <section id="services" className="section section-surface-0 capability-trigger">
          <div className="section-inner">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="section-label mb-2">{t("home.capabilities")}</p>
              <h2 className="section-heading">{t("home.servicesTitle")}</h2>
              <p className="section-subheading">
                {language === "en"
                  ? "From comprehensive web applications and workflow automation to civil engineering and interior architecture, we deliver precision-guided solutions."
                  : "ওয়েব ডেভেলপমেন্ট ও ওয়ার্কফ্লো অটোমেশন থেকে শুরু করে সিভিল ইঞ্জিনিয়ারিং ও ইন্টেরিয়র আর্কিটেকচার পর্যন্ত, আমরা বিশ্বমানের নিখুঁত সমাধান প্রদান করি।"}
              </p>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 sm:flex-wrap sm:justify-center scrollbar-none max-w-full mb-10">
              {serviceCategories.map((cat) => {
                const isActive = selectedServiceCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedServiceCategory(cat.id)}
                    className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25 font-bold"
                        : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
                    }`}
                  >
                    {language === "bn" ? cat.labelBn : cat.labelEn}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
              {filteredServices.map((service: ServiceType, idx: number) => (
                <div
                  key={service.id || idx}
                  className="capability-card-anim rounded-[28px] border border-[#D6EEF5] dark:border-border bg-white dark:bg-card p-7 sm:p-8 flex flex-col justify-between text-foreground shadow-[0_20px_50px_rgba(14,116,144,0.08)] hover:border-[#0891B2]/50 hover:shadow-[0_24px_60px_rgba(14,116,144,0.14)] transition-all duration-300 relative group overflow-hidden"
                >
                  {/* Subtle Blueprint Grid Pattern in Top-Right Corner */}
                  <div className="absolute top-0 right-0 w-44 h-44 bg-[radial-gradient(#0891b2_1.2px,transparent_1.2px)] [background-size:14px_14px] opacity-[0.08] pointer-events-none rounded-tr-[28px]" />

                  {/* Soft Cyan Gradient Blob Behind Metric Badge */}
                  <div className="absolute -top-10 -right-10 w-52 h-52 bg-[#F0FBFF] dark:bg-primary/10 rounded-full blur-3xl pointer-events-none" />

                  {/* Architectural Corner Accents */}
                  <div className="absolute top-3.5 left-3.5 w-2 h-2 border-t border-l border-[#0891B2]/30 pointer-events-none" />
                  <div className="absolute bottom-3.5 right-3.5 w-2 h-2 border-b border-r border-[#0891B2]/30 pointer-events-none" />

                  <div className="relative z-10 space-y-5">
                    {/* Top Header: Headings + Right Floating Metric Badge */}
                    <div className="flex items-start justify-between gap-4">
                      {/* Title & Subtitle Stack */}
                      <div className="flex-1 min-w-0">
                        {/* Category Label: 11-12px uppercase */}
                        {service.category && (
                          <div className="text-[11px] sm:text-xs font-mono font-bold tracking-wider text-[#64748B] dark:text-muted-foreground uppercase mb-1.5 leading-none">
                            {getTranslatedCategory(service.category, language)}
                          </div>
                        )}

                        {/* Main Service Title: 24-28px, 700 weight, 1.18 line-height, max 2 lines */}
                        <h3 className="font-heading font-bold text-[22px] sm:text-[24px] lg:text-[26px] tracking-tight text-[#0F172A] dark:text-heading group-hover:text-[#0891B2] transition-colors leading-[1.18] line-clamp-2">
                          {getTranslatedService(service, "title")}
                        </h3>

                        {/* Accent Subtitle in Teal: 15-17px with reduced gap */}
                        <p className="text-[15px] sm:text-base font-semibold text-[#0891B2] dark:text-primary mt-1 line-clamp-1 leading-snug">
                          {service.subtitle || (language === "en" ? "Intelligent Design Solutions" : "ইন্টেলিজেন্ট ডিজাইন সলিউশন")}
                        </p>
                      </div>

                      {/* Floating Metric Badge in Top-Right: ~90-100px */}
                      <div className="shrink-0">
                        <div
                          title={language === "bn" ? "সম্পন্ন প্রজেক্ট সংখ্যা" : "Completed Projects"}
                          className="w-[84px] h-[78px] sm:w-[90px] sm:h-[82px] rounded-[18px] bg-[#F0FBFF] dark:bg-primary/10 border border-[#BCE3ED] dark:border-primary/30 flex flex-col items-center justify-center p-2 shadow-sm shadow-[#0E7490]/5"
                        >
                          <span className="text-2xl sm:text-[28px] font-bold font-mono text-[#0E7490] dark:text-primary leading-none tabular-nums mb-1">
                            {language === "bn"
                              ? toBengaliNumerals(getServiceCompletedCount(service))
                              : getServiceCompletedCount(service).replace("+", "")}
                          </span>
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#64748B] dark:text-muted-foreground leading-none">
                            {language === "bn" ? "প্রজেক্ট" : "Projects"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-[15px] sm:text-base text-[#475569] dark:text-muted-foreground leading-[1.65] font-sans line-clamp-3 my-4">
                      {getTranslatedService(service, "description")}
                    </p>

                    {/* 2-Column Feature List */}
                    {service.features && service.features.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 my-5">
                        {service.features.map((feat: string, fIdx: number) => (
                          <div key={fIdx} className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-[#F0FBFF] dark:bg-primary/10 border border-[#D6EEF5] dark:border-primary/20 text-[#0891B2] dark:text-primary flex items-center justify-center shrink-0">
                              {getFeatureIcon(feat, fIdx)}
                            </div>
                            <span className="text-sm font-medium text-[#0F172A] dark:text-foreground/90 leading-snug">
                              {feat}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Workflow Section (Horizontal Progress Timeline) */}
                    {service.workflowSteps && service.workflowSteps.length > 0 && (
                      <div className="pt-2">
                        <div className="text-xs font-mono font-bold tracking-widest text-[#64748B] dark:text-muted-foreground/80 uppercase mb-3">
                          {language === "bn" ? "ওয়ার্কফ্লো" : "Workflow"}
                        </div>

                        {/* 4 Connected Circular Steps with Connecting Line */}
                        <div className="relative pt-1 pb-1">
                          {/* Horizontal connecting line positioned at the center of the 32px circles (16px from top) */}
                          <div className="absolute top-[17px] left-8 right-8 h-[2px] bg-[#D6EEF5] dark:bg-border pointer-events-none" />

                          <div className="grid grid-cols-4 gap-2 relative z-10">
                            {service.workflowSteps.slice(0, 4).map((step: string, sIdx: number) => {
                              const isFirst = sIdx === 0;
                              return (
                                <div key={sIdx} className="flex flex-col items-center text-center group/step">
                                  {/* Step Circle */}
                                  <div
                                    className={`w-8 h-8 rounded-full flex items-center justify-center font-mono font-bold text-xs transition-all ${
                                      isFirst
                                        ? "bg-[#0891B2] text-white border-2 border-[#0891B2] ring-4 ring-[#F0FBFF] dark:ring-primary/20 shadow-sm shadow-[#0891B2]/30"
                                        : "bg-white dark:bg-card border-2 border-[#D6EEF5] dark:border-border text-[#64748B] dark:text-muted-foreground group-hover/step:border-[#0891B2] group-hover/step:text-[#0891B2]"
                                    }`}
                                  >
                                    {language === "bn" ? toBengaliNumerals(sIdx + 1) : sIdx + 1}
                                  </div>

                                  {/* Step Label Underneath */}
                                  <span
                                    className={`text-[11px] sm:text-xs leading-tight mt-2.5 line-clamp-2 px-1 ${
                                      isFirst
                                        ? "font-bold text-[#0891B2] dark:text-primary"
                                        : "font-semibold text-[#334155] dark:text-foreground/80"
                                    }`}
                                  >
                                    {step.split(":")[0]}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bottom CTA Area */}
                  <div className="border-t border-[#D6EEF5] dark:border-border pt-5 mt-6 flex items-center justify-between relative z-10">
                    {/* Left: Large Text Link with Animated Arrow */}
                    <Link
                      href={`/services/${service.id || idx}`}
                      id={`home-service-learn-${service.id || idx}`}
                      className="inline-flex items-center gap-2 text-base font-heading font-bold text-[#0891B2] dark:text-primary hover:gap-3 transition-all cursor-pointer group/link"
                    >
                      <span>{language === "en" ? "Learn More" : "বিস্তারিত জানুন"}</span>
                      <RiArrowRightLine className="text-lg transition-transform group-hover/link:translate-x-1" />
                    </Link>

                    {/* Right: Small Vertical Divider + Tagline */}
                    <div className="flex items-center">
                      <div className="h-8 w-px bg-[#D6EEF5] dark:border-border mx-4 hidden sm:block" />

                      <div className="text-right hidden sm:block">
                        <div className="text-[10px] font-mono font-bold tracking-widest text-[#0E7490] dark:text-primary uppercase leading-tight">
                          ENGINEERED FOR SCALE
                        </div>
                        <div className="text-[11px] font-sans font-medium text-[#64748B] dark:text-muted-foreground leading-tight mt-0.5">
                          Modern Architecture • Production Ready
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Featured Courses ───────────────────────────────────────────────── */}
        <section className="section section-surface-2 courses-section">
          <div className="section-inner">
            <div className="flex items-end justify-between mb-12">
              <div>
                <p className="section-label mb-2">{t("home.learnSkills")}</p>
                <h2 className="section-heading !mb-0">{t("home.featuredCourses")}</h2>
              </div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1 text-sm font-heading font-bold text-primary hover:underline"
              >
                {t("home.viewAllCourses")} <RiArrowRightLine />
              </Link>
            </div>

            {courses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-12 text-center bg-card max-w-lg mx-auto">
                <RiGraduationCapLine className="text-4xl text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground font-medium">
                  {language === "en" ? "No active training courses found. Please check back later." : "কোনো সক্রিয় কোর্স খুঁজে পাওয়া যায়নি। অনুগ্রহ করে পরবর্তীতে আবার দেখুন।"}
                </p>
              </div>
            ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((course) => (
                <Link
                  key={course.id}
                  href={`/courses/${course.id}`}
                  className="technical-card group overflow-hidden flex flex-col rounded-xl blueprint-corners"
                >
                  <div className="blueprint-corners-inner" />
                  {/* Thumbnail */}
                  <div className="h-44 relative overflow-hidden bg-muted shrink-0">
                    <img
                      src={getCourseImage(course.title)}
                      alt={course.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
                    />
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors duration-200" />
                    <div className="absolute top-3 right-3 z-10">
                      <span className="px-3 py-1 rounded-full bg-primary/95 text-primary-foreground text-xs font-mono font-bold shadow-sm">
                        {formatPrice(course.price)}
                      </span>
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <span className="text-xs text-muted-foreground font-mono font-semibold uppercase">{course.instructorName || (language === "en" ? "Victory Design & Construction Team" : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন টিম")}</span>
                      <h3 className="font-heading font-bold text-base sm:text-lg text-heading leading-snug group-hover:text-primary transition-colors line-clamp-2">
                        {course.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2 font-sans">{course.description}</p>
                    </div>
                    <div className="flex items-center justify-between border-t border-border/60 pt-3">
                      <span className="font-mono font-bold text-sm text-heading">{formatPrice(course.price)}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-primary font-heading font-bold uppercase tracking-wider">
                        {language === "en" ? "Get Enrolled" : "এনরোল করুন"} <RiArrowRightLine />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            )}
          </div>
        </section>

        {/* ── Client & Partners Carousel ─────────────────────────────────────── */}
        {corporatePartners.length > 0 && (
          <section className="section section-surface-1">
            <div className="section-inner">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <p className="section-label mb-2">
                  {language === "en" ? "Corporate Alliances" : "আমাদের ক্লায়েন্ট ও অংশীদারগণ"}
                </p>
                <h2 className="section-heading">
                  {language === "en" ? "Supported & Trusted By" : "সমর্থিত ও বিশ্বস্ত সংস্থা সমূহ"}
                </h2>
                <p className="section-subheading">
                  {language === "en"
                    ? "Proudly collaborating with leading government authorities, real estate developers, and construction enterprises across Bangladesh."
                    : "বাংলাদেশের শীর্ষস্থানীয় সরকারি কর্তৃপক্ষ, রিয়েল এস্টেট ডেভেলপার এবং নির্মাণ প্রতিষ্ঠানের সাথে যৌথভাবে কাজ করতে আমরা গর্বিত।"}
                </p>
              </div>

              <div className="relative overflow-hidden py-4">
                {/* side gradient masks */}
                <div className="absolute left-0 top-0 z-10 h-full w-24 bg-gradient-to-r from-background via-background/90 to-transparent pointer-events-none" />
                <div className="absolute right-0 top-0 z-10 h-full w-24 bg-gradient-to-l from-background via-background/90 to-transparent pointer-events-none" />

                <div className="flex items-center gap-6 animate-marquee whitespace-nowrap hover:[animation-play-state:paused]">
                  {(corporatePartners.length < 6
                    ? [...corporatePartners, ...corporatePartners, ...corporatePartners]
                    : [...corporatePartners, ...corporatePartners]
                  ).map((partner, idx) => {
                    const partnerName = language === "bn" && partner.nameBn ? partner.nameBn : partner.name;
                    const sectorName = language === "bn" && partner.roleOrSectorBn ? partner.roleOrSectorBn : partner.roleOrSector;

                    return (
                      <div
                        key={`${partner.id}-${idx}`}
                        className="group flex items-center gap-4 px-5 py-3.5 rounded-2xl border border-border bg-card/90 backdrop-blur-md shadow-xs hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 shrink-0 blueprint-corners cursor-pointer"
                      >
                        <div className="blueprint-corners-inner" />
                        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 shadow-xs">
                          {partner.imageUrl ? (
                            <img src={partner.imageUrl} alt={partner.name} className="w-6 h-6 object-contain" />
                          ) : (
                            <RiBuilding4Line className="text-xl" />
                          )}
                        </div>

                        <div className="space-y-0.5 text-left">
                          <h4 className="font-heading font-bold text-sm sm:text-base text-heading group-hover:text-primary transition-colors">
                            {partnerName}
                          </h4>
                          <span className="inline-block text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground group-hover:text-muted-foreground/80">
                            {sectorName}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ── Client Feedbacks (3D Orbiting Circular Carousel) ───────────────────────── */}
        {displayClientFeedbacks.length > 0 && (
          <section className="section section-surface-0 relative overflow-hidden">
            {/* Abstract background shapes */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden opacity-30">
              <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] rounded-full bg-primary/10 blur-[120px]" />
              <div className="absolute top-[40%] -right-[10%] w-[40%] h-[60%] rounded-full bg-secondary/10 blur-[100px]" />
            </div>

            <div className="section-inner relative z-10">
              <div className="max-w-6xl mx-auto">
                <OrbitingTestimonials
                  testimonials={displayClientFeedbacks}
                  language={language}
                  getTranslatedFeedback={getTranslatedClientFeedback}
                />
              </div>
            </div>
          </section>
        )}

        {/* ── Student Reviews & Success Stories ─────────────────────────────── */}
        {displayStudentFeedbacks.length > 0 && (
          <section className="section section-surface-1 relative overflow-hidden py-16 sm:py-24">
          {/* Subtle Ambient Background Gradients */}
          <div className="absolute top-0 -left-20 w-96 h-96 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
          <div className="absolute top-1/2 -right-20 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none" />

          <div className="section-inner relative z-10 max-w-6xl mx-auto space-y-12">
            
            {/* Header */}
            <div className="text-center space-y-3.5 max-w-2xl mx-auto">
              <span className="badge-engineering">
                <RiGraduationCapLine className="text-sm" />
                <span>{language === "en" ? "STUDENT REVIEWS" : "শিক্ষার্থীদের রিভিউ"}</span>
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold text-heading tracking-tight text-balance">
                {language === "en" ? (
                  <>What Our <span className="text-primary">Students</span> Say</>
                ) : (
                  <>আমাদের শিক্ষার্থীরা <span className="text-primary">কী বলেন</span></>
                )}
              </h2>
              <p className="text-base sm:text-lg text-muted-foreground font-sans">
                {language === "en"
                  ? "Real feedback from learners who are building their careers with VDCBD."
                  : "VDCBD-এর সাথে নিজেদের ক্যারিয়ার গড়ে তুলছেন এমন শিক্ষার্থীদের বাস্তব প্রতিক্রিয়া।"}
              </p>
            </div>

            {/* 3 Cards Slider Container with Navigation Buttons */}
            <div className="relative px-2 sm:px-4">
              
              {/* Left Arrow Button */}
              <button
                onClick={() =>
                  setStudentFeedbackIdx(
                    (prev) => (prev - 1 + displayStudentFeedbacks.length) % displayStudentFeedbacks.length
                  )
                }
                aria-label="Previous review"
                className="absolute -left-2 sm:-left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-card border border-border shadow-sm hover:shadow-md hover:bg-muted/80 flex items-center justify-center text-foreground transition-all cursor-pointer group"
              >
                <RiArrowLeftSLine className="text-2xl group-hover:-translate-x-0.5 transition-transform" />
              </button>

              {/* Right Arrow Button */}
              <button
                onClick={() =>
                  setStudentFeedbackIdx(
                    (prev) => (prev + 1) % displayStudentFeedbacks.length
                  )
                }
                aria-label="Next review"
                className="absolute -right-2 sm:-right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-card border border-border shadow-sm hover:shadow-md hover:bg-muted/80 flex items-center justify-center text-foreground transition-all cursor-pointer group"
              >
                <RiArrowRightSLine className="text-2xl group-hover:translate-x-0.5 transition-transform" />
              </button>

              {/* 3 Review Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {[0, 1, 2].map((offset) => {
                  const idx = (studentFeedbackIdx + offset) % displayStudentFeedbacks.length;
                  const feedback = displayStudentFeedbacks[idx];
                  if (!feedback) return null;

                  return (
                    <div
                      key={idx}
                      className="p-6 sm:p-7 rounded-3xl bg-card border border-border shadow-sm hover:shadow-md hover:border-primary/40 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group"
                    >
                      <div>
                        {/* Card Header: Avatar, Name, Role & 5 Stars */}
                        <div className="flex items-center justify-between gap-3 mb-5">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <img
                              src={(feedback as any).avatar || studentFeedbacks[idx % studentFeedbacks.length]?.avatar}
                              alt={getTranslatedStudentFeedback(feedback, "name")}
                              className="w-12 h-12 rounded-full object-cover border-2 border-border shadow-xs shrink-0"
                            />
                            <div className="min-w-0">
                              <h4 className="font-heading font-bold text-base sm:text-lg text-heading leading-tight truncate">
                                {getTranslatedStudentFeedback(feedback, "name")}
                              </h4>
                              <p className="text-xs sm:text-sm text-muted-foreground font-medium leading-tight truncate mt-0.5">
                                {getTranslatedStudentFeedback(feedback, "role")}
                              </p>
                            </div>
                          </div>

                          {/* 5 Stars */}
                          <div className="flex items-center gap-0.5 text-amber-400 text-xs shrink-0">
                            {[...Array(5)].map((_, sIdx) => (
                              <RiStarFill key={sIdx} />
                            ))}
                          </div>
                        </div>

                        {/* Quote Icon & Feedback Text */}
                        <RiDoubleQuotesL className="text-3xl text-primary/40 mb-2" />
                        <p className="text-sm text-muted-foreground leading-relaxed font-sans font-normal mb-6 line-clamp-5">
                          "{getTranslatedStudentFeedback(feedback, "text")}"
                        </p>
                      </div>

                      {/* Course Tag */}
                      <div className="pt-2">
                        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 text-primary border border-primary/20 text-xs font-semibold font-mono group-hover:bg-primary/15 transition-colors">
                          <RiBookOpenLine className="text-sm" />
                          <span>{getTranslatedStudentFeedback(feedback, "course")}</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Row: Social Proof + Pagination Dots */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-6 mt-4">
              
              {/* Left: 3 Avatars + Copy */}
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2 shrink-0">
                  <img
                    src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=120&auto=format&fit=crop"
                    alt="Learner"
                    className="w-8 h-8 rounded-full border-2 border-border object-cover shadow-xs"
                  />
                  <img
                    src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=120&auto=format&fit=crop"
                    alt="Learner"
                    className="w-8 h-8 rounded-full border-2 border-border object-cover shadow-xs"
                  />
                  <img
                    src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=120&auto=format&fit=crop"
                    alt="Learner"
                    className="w-8 h-8 rounded-full border-2 border-border object-cover shadow-xs"
                  />
                </div>
                <span className="text-xs sm:text-sm text-muted-foreground font-medium leading-tight">
                  {language === "en"
                    ? "Join 5,000+ learners building brighter futures with VDCBD"
                    : "VDCBD-এর সাথে ৫,০০০+ শিক্ষার্থীর উজ্জ্বল ভবিষ্যৎ গড়ার যাত্রায় যুক্ত হোন"}
                </span>
              </div>

              {/* Center: Pagination Dots */}
              <div className="flex items-center gap-2">
                {[0, 1, 2].map((dotIdx) => {
                  const isActive = studentFeedbackIdx % 3 === dotIdx;
                  return (
                    <button
                      key={dotIdx}
                      onClick={() => setStudentFeedbackIdx(dotIdx)}
                      aria-label={`Go to slide ${dotIdx + 1}`}
                      className={`rounded-full transition-all cursor-pointer ${
                        isActive
                          ? "w-3 h-3 bg-primary shadow-xs"
                          : "w-2 h-2 bg-muted-foreground/30 hover:bg-muted-foreground/60"
                      }`}
                    />
                  );
                })}
              </div>

            </div>

          </div>
        </section>
        )}

        {/* ── FAQ Section ───────────────────────────────────────────────────── */}
        <section id="faqs" className="section section-surface-3">
          <div className="section-inner text-center space-y-12">
            <div className="space-y-4 max-w-xl mx-auto">
              <p className="section-label mb-2">
                {language === "en" ? "Common Questions" : "সাধারণ প্রশ্নসমূহ"}
              </p>
              <h2 className="section-heading">
                {language === "en" ? "Frequently Asked Questions" : "সচরাচর জিজ্ঞাস্য প্রশ্নাবলী"}
              </h2>
              <p className="section-subheading">
                {language === "en"
                  ? "Find answers to commonly asked questions about our architectural designs, structural certifications, and consultancy services."
                  : "আমাদের আর্কিটেকচারাল ডিজাইন, স্ট্রাকচারাল ডিজাইন এবং কনসালটেন্সি সার্ভিস সম্পর্কিত সাধারণ প্রশ্নের উত্তর এখানে জানুন।"}
              </p>
            </div>
            <FaqAccordion />
          </div>
        </section>

        {/* ── Call to Action Section ─────────────────────────────────────────── */}
        <section className="section section-surface-0 !pb-24">
          <div className="section-inner">
            <div className="relative rounded-3xl overflow-hidden bg-primary text-white p-8 sm:p-12 md:p-16 shadow-xl border border-primary/20">
            <div className="absolute -right-32 top-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-white/[0.03] pointer-events-none" />
            <div className="absolute -right-24 top-1/2 -translate-y-1/2 w-[580px] h-[580px] rounded-full bg-white/[0.06] pointer-events-none" />
            <div className="absolute -right-16 top-1/2 -translate-y-1/2 w-[460px] h-[460px] rounded-full bg-white/[0.09] pointer-events-none" />
            <div className="absolute -right-8 top-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full bg-white/[0.12] pointer-events-none" />
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[220px] h-[220px] rounded-full bg-white/[0.15] pointer-events-none" />
            <div className="absolute right-8 top-1/2 -translate-y-1/2 w-[100px] h-[100px] rounded-full bg-white/[0.18] pointer-events-none" />

            <div className="relative z-10 max-w-2xl space-y-6 text-left">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold tracking-tight text-white leading-tight text-balance">
                {language === "en" ? "Let's Get In Touch." : "আসুন যোগাযোগ করি।"}
              </h2>
              
              <p className="text-sm sm:text-base lg:text-lg text-white/90 leading-relaxed font-sans max-w-xl text-pretty">
                {language === "en"
                  ? "We are committed to delivering innovative design solutions, quality construction, and reliable engineering consultancy tailored to your needs."
                  : "আমরা আপনার প্রয়োজন অনুযায়ী উদ্ভাবনী ডিজাইন সলিউশন, মানসম্মত নির্মাণ এবং নির্ভরযোগ্য ইঞ্জিনিয়ারিং পরামর্শ প্রদানে প্রতিশ্রুতিবদ্ধ।"}
              </p>
              
              <div className="flex flex-wrap gap-4 pt-2">
                <a
                  href="tel:+8801779481486"
                  className="inline-flex items-center justify-between gap-3 px-6 py-3.5 rounded-full bg-zinc-950 text-white hover:bg-zinc-900 transition-all active:scale-[0.98] text-xs sm:text-sm font-medium shadow-lg cursor-pointer"
                >
                  <span>{language === "en" ? "Call our engineers now" : "আমাদের ইঞ্জিনিয়ারদের কল করুন"}</span>
                  <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-zinc-500 via-zinc-200 to-zinc-100 shadow-[inset_-1px_-1px_2px_rgba(0,0,0,0.6),0_1px_1px_rgba(255,255,255,0.4)]" />
                </a>
                <a
                  href="https://calendly.com/mmsmaruf-official/new-meeting"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between gap-3 px-6 py-3.5 rounded-full bg-zinc-950 text-white hover:bg-zinc-900 transition-all active:scale-[0.98] text-xs sm:text-sm font-medium shadow-lg cursor-pointer"
                >
                  <span>{language === "en" ? "Schedule a meeting" : "মিটিং সিডিউল করুন"}</span>
                  <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-zinc-500 via-zinc-200 to-zinc-100 shadow-[inset_-1px_-1px_2px_rgba(0,0,0,0.6),0_1px_1px_rgba(255,255,255,0.4)]" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      </main>
      
      {/* ── Details Modals for Services ────────────────────────────────────── */}
      {selectedService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="rounded-2xl border border-border bg-card p-6 md:p-8 space-y-4 shadow-2xl w-full max-w-lg animate-in fade-in zoom-in-95 duration-150 relative text-foreground blueprint-corners">
            <div className="blueprint-corners-inner" />
            <button
              onClick={() => setSelectedService(null)}
              className="absolute top-4 right-4 p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors cursor-pointer"
            >
              <RiCloseLine className="text-xl" />
            </button>
            
            <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold mb-4 shadow-xs text-2xl">
              {getServiceIcon(selectedService.iconName)}
            </div>

            <h3 className="font-heading font-bold text-lg sm:text-xl text-heading border-b border-border/85 pb-2">
              {getTranslatedService(selectedService, "title")}
            </h3>
            
            <p className="text-sm text-muted-foreground font-sans leading-relaxed">
              {getTranslatedService(selectedService, "description")}
            </p>
            
            <div className="rounded-xl bg-muted/50 p-4 border border-border/60 text-sm leading-relaxed text-muted-foreground font-sans">
              {getTranslatedService(selectedService, "details")}
            </div>

            <div className="flex justify-end pt-3">
              <button
                onClick={() => setSelectedService(null)}
                className="px-6 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-heading font-bold hover:opacity-90 transition-opacity cursor-pointer"
              >
                {language === "en" ? "Got It, Thanks" : "ঠিক আছে, ধন্যবাদ"}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}