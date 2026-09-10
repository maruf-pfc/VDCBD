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
} from "react-icons/ri";
import { courseService } from "@/services/course.service";
import { projectService } from "@/services/project.service";
import { serviceService } from "@/services/service.service";
import type { CourseResponseDto, ServiceResponseDto } from "@/types";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { CmsContent } from "@/components/cms-content";
import { FaqAccordion } from "@/components/faq-accordion";
import { SeminarsSection } from "@/components/seminars-section";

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
  },
  {
    title: "Structural Engineering & Analysis",
    description: "Detailed safety analysis, BNBC-compliant structural designs, ETABS modeling, and cost-efficient reinforcement drafting.",
    details: "Using state-of-the-art software like ETABS, SAFE, and Revit, we deliver high-performance structural systems optimized for seismic loads, wind resistance, and optimal steel-to-concrete ratios.",
    iconName: "beam",
    features: ["Seismic resistance", "ETABS analysis", "Soil analysis matching", "Cost-optimized steel"],
    workflowSteps: ["Soil Report Review", "Load Calculation", "ETABS Modeling", "Reinforcement Drafting"],
    category: "Structural",
  },
  {
    title: "MEP Coordination & Routing",
    description: "Full MEP coordination using Revit, routing mechanical ducts, electrical conduits, and plumbing networks to ensure a clash-free installation.",
    details: "We run detailed Navisworks clash reports and system routing optimization to resolve spatial issues before fabrication, saving substantial construction costs and time.",
    iconName: "settings",
    features: ["Mechanical duct routing", "Electrical conduit modeling", "Plumbing layouts", "Navisworks clash detection"],
    workflowSteps: ["Routing & System Planning", "Individual System Layouts", "Inter-disciplinary Coordination", "Clash Resolution & Delivery"],
    category: "MEP",
  },
  {
    title: "BIM Management & Coordination",
    description: "Professional BIM project management, establishing the BIM Execution Plan (BEP), setting up Common Data Environments (CDE), and workshared models.",
    details: "We oversee model federation, run coordination meetings, and ensure strict compliance with international standards (such as ISO 19650) to streamline multi-party delivery.",
    iconName: "network",
    features: ["BIM Execution Plan (BEP)", "Common Data Environment setup", "Clash management & reviews", "ISO 19650 compliance"],
    workflowSteps: ["BEP Setup & Alignment", "CDE & Worksharing Init", "Regular Coordination Meetings", "As-Built Delivery"],
    category: "Coordination",
  },
  {
    title: "Interior Design & Space Planning",
    description: "Modern interior styling, custom furniture designs, ceiling decoration, and bespoke residential/commercial space revamping.",
    details: "We transform standard spaces into inspiring environments. Our interior division handles corporate workspace designs, retail outlets, residential flats, lighting design, acoustics, and full execution.",
    iconName: "interior",
    features: ["Bespoke furniture", "Lighting plans", "Acoustic panels", "Modern styling"],
    workflowSteps: ["Site Measurement", "Moodboards", "3D Mockups", "Material Selection"],
    category: "Interior",
  },
  {
    title: "Quantity Takeoff & Cost Estimation",
    description: "Advanced material takeoff and construction cost estimation from 2D drawings and 3D BIM models, ensuring accurate budget planning.",
    details: "We perform accurate rate analysis, material quantity takeoffs, and compile complete Bills of Quantities (BOQ) to keep project development financially transparent and on budget.",
    iconName: "settings",
    features: ["3D model-based takeoffs", "Detailed material breakdown", "Cost estimations & budget plans", "BOQ preparation"],
    workflowSteps: ["Drawing & Model Review", "Quantity Takeoff Extraction", "Rate Analysis & Estimating", "BOQ Generation & Reporting"],
    category: "Estimation",
  },
  {
    title: "Site Supervision & Quality Control",
    description: "On-site engineering supervision, safety auditing, and design compliance checking to ensure construction matches plans.",
    details: "Eliminate contractor errors by having our senior designers and structural engineers run routine checks, inspect reinforcement placements, verify materials, and issue approvals.",
    iconName: "construction",
    features: ["Routine checks", "Design compliance check", "Contractor work audit", "Checklist approvals"],
    workflowSteps: ["Site Visit Scheduling", "Checklist Inspection", "Correction Orders", "Final Sign-off"],
    category: "Supervision",
  },
  {
    title: "Structural Steel & Rebar Detailing",
    description: "Precise reinforcement and structural steel modeling and detailing, delivering exact shop drawings and cutting schedules.",
    details: "We work with structural engineers to provide rebar bending schedules, steel connection detailing, pre-fabrication shop drawings, and exact material breakdowns.",
    iconName: "beam",
    features: ["Rebar bending schedules", "Steel connection details", "Pre-fabrication shop drawings", "Material lists"],
    workflowSteps: ["Detailed Specifications Review", "3D Detailing Model Creation", "Shop Drawing Generation", "Fabricator Sign-off & Quality Audit"],
    category: "Detailing",
  }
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
  }
];

const studentFeedbacks = [
  {
    name: "Mahbubur Rahman",
    role: "Junior Structural Engineer",
    text: "The Revit and ETABS training course completely transformed my career. The lessons are practical, structured, and focus on real building analysis rather than just software features."
  },
  {
    name: "Sumiya Tasnim",
    role: "Interior Design Architect",
    text: "I enrolled in the Modern Interior Design course. It gave me the skills to draft blueprints, render models in 3ds Max, and manage client expectations. Truly professional!"
  },
  {
    name: "Engr. Nafis Imtiaz",
    role: "Site Inspector",
    text: "The Site Engineering and Construction Management course is a must-have for fresh graduates. The field calculations and checklist guidelines are incredibly valuable on site."
  }
];

function getServiceIcon(name?: string) {
  switch (name) {
    case "beam":         return <RiBuilding2Line className="text-lg" />;
    case "settings":     return <RiSettings4Line className="text-lg" />;
    case "network":      return <RiShareLine className="text-lg" />;
    case "architecture": return <RiBuildingLine className="text-lg" />;
    case "interior":     return <RiPencilRulerLine className="text-lg" />;
    case "construction": return <RiHammerLine className="text-lg" />;
    default:             return <RiServiceLine className="text-lg" />;
  }
}

export default function HomePage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const [currentBanner, setCurrentBanner] = useState(0);
  const [selectedService, setSelectedService] = useState<ServiceType | null>(null);
  const [clientFeedbackIdx, setClientFeedbackIdx] = useState(0);
  const [studentFeedbackIdx, setStudentFeedbackIdx] = useState(0);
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
        }
      }
    }
    return feedback[key];
  };

  const getTranslatedStudentFeedback = (feedback: typeof displayStudentFeedbacks[0], key: "name" | "role" | "text") => {
    if (!feedback) return "";
    if (language === "bn") {
      const idx = studentFeedbacks.findIndex(f => f.name === feedback.name);
      if (idx !== -1) {
        switch (idx) {
          case 0:
            if (key === "name") return "মাহবুবুর রহমান";
            if (key === "role") return "জুনিয়র স্ট্রাকচারাল ইঞ্জিনিয়ার";
            return "Revit এবং ETABS ট্রেনিং কোর্সটি আমার ক্যারিয়ারকে সম্পূর্ণ বদলে দিয়েছে। তাদের লেসনগুলো খুবই প্র্যাকটিক্যাল, গোছানো এবং শুধুমাত্র সফটওয়্যারের ফিচার শেখানোর বদলে বাস্তব বিল্ডিং ডিজাইনে জোর দেয়।";
          case 1:
            if (key === "name") return "সুমাইয়া তাসনিম";
            if (key === "role") return "ইন্টেরিয়র ডিজাইন স্থপতি";
            return "আমি মডার্ন ইন্টেরিয়র ডিজাইন কোর্সে ভর্তি হয়েছিলাম। এটি আমাকে ব্লুপ্রিন্ট ড্রাফট করতে, 3ds Max-এ রেন্ডার করতে এবং ক্লায়েন্টের প্রত্যাশা পূরণ করতে শিখিয়েছে। সত্যিই অসাধারণ!";
          case 2:
            if (key === "name") return "ইঞ্জি. নাফিস ইমতিয়াজ";
            if (key === "role") return "সাইট ইন্সপেক্টর";
            return "নতুন গ্র্যাজুয়েটদের জন্য সাইট ইঞ্জিনিয়ারিং এবং কনস্ট্রাকশন ম্যানেজমেন্ট কোর্সটি আবশ্যক। মাঠ পর্যায়ের হিসাব-নিকাশ এবং চেকলিস্ট গাইডলাইনগুলো সাইটে কাজ করার সময় অত্যন্ত মূল্যবান ভূমিকা পালন করে।";
        }
      }
    }
    return feedback[key];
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
      }
    }
    if (key === "details") {
      return service.details || (service.features ? service.features.join(" · ") : "");
    }
    return service[key] || "";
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

  const courses: CourseResponseDto[] = coursesData?.data?.slice(0, 3) ?? [];
  const dbFeedbacks = feedbacksData?.data ?? [];
  const dbProjects = projectsData?.data ?? [];

  const featuredProjects = dbProjects.filter(p => p.isFeaturedReview && p.clientReview && p.clientReview.trim().length > 0);
  const sourceProjects = featuredProjects.length > 0 ? featuredProjects.slice(0, 6) : dbProjects.filter(p => p.clientReview && p.clientReview.trim().length > 0).slice(0, 6);

  const dbProjectFeedbacks = sourceProjects
    .map((p) => ({
      name: p.clientReviewerName || p.clientName || "Valued Client",
      role: p.clientName ? `${p.title} • ${p.clientName}` : p.title,
      text: p.clientReview!,
    }));

  const displayClientFeedbacks =
    dbProjectFeedbacks.length > 0 ? dbProjectFeedbacks : clientFeedbacks;

  const displayServices = servicesData?.data && servicesData.data.length > 0
    ? servicesData.data
    : services;

  const displayStudentFeedbacks = dbFeedbacks.length > 0
    ? dbFeedbacks.map((f) => ({
        name: f.userFullName,
        role: f.courseTitle,
        text: f.comment,
      }))
    : studentFeedbacks;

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
        <section className="section section-surface-0 !pt-8 lg:!pt-14 !pb-0">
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
                      <span className="inline-flex px-3 py-1 sm:px-4 sm:py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[10px] sm:text-xs font-semibold hero-text-anim">
                        {language === "en" ? "VDCBD Consultancy & Academy" : "ভিডিসিবিডি কনসালটেন্সি ও একাডেমি"}
                      </span>

                      <h1 className="text-xl xs:text-2xl sm:text-4xl lg:text-5xl font-extrabold leading-tight hero-text-anim text-white">
                        {getBannerTitle(banner.title, index)}
                      </h1>

                      <div className="text-xs xs:text-sm sm:text-base text-white/80 leading-relaxed max-w-xl hero-text-anim">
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
                          className="inline-flex items-center gap-1.5 sm:gap-2 px-5 py-2.5 rounded bg-primary text-primary-foreground text-xs sm:text-sm font-heading font-bold transition-all hover:opacity-90 active:scale-98 shadow-sm"
                        >
                          {language === "en" ? "Explore Curriculum" : "কারিকুলাম এক্সপ্লোর করুন"}
                          <RiArrowRightLine className="text-xs sm:text-sm" />
                        </Link>

                        <Link
                          href="/contact"
                          className="inline-flex items-center gap-1.5 sm:gap-2 px-5 py-2.5 rounded border border-white/20 bg-white/10 backdrop-blur-md text-white text-xs sm:text-sm font-heading font-bold transition-all hover:bg-white/20 active:scale-98"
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
        <section ref={statsRef} className="section section-surface-1 !py-12 stat-card-trigger">
          <div className="section-inner">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {stats.map(({ label, value, icon: Icon }) => (
                <div
                  key={label}
                  className="technical-card stat-card stat-card-anim flex flex-col items-center text-center p-5 rounded-md"
                >
                  <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center mb-3">
                    <Icon className="text-primary text-xl" />
                  </div>
                  <div className="text-2xl font-heading font-bold text-heading">
                    <AnimatedCounter value={value} />
                  </div>
                  <div className="text-[11px] font-sans font-semibold text-muted-foreground mt-0.5">{getTranslatedStatLabel(label)}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Free / Paid Seminars Schedule ─────────────────────────────────── */}
        <SeminarsSection />

        {/* ── Featured Services ─────────────────────────────────────────────── */}
        <section className="section section-surface-0 capability-trigger">
          <div className="section-inner">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-primary text-xs font-semibold uppercase tracking-wider mb-2">{t("home.capabilities")}</p>
              <h2 className="text-3xl font-heading font-bold text-heading">{t("home.servicesTitle")}</h2>
              <p className="text-sm text-muted-foreground mt-2 font-sans">
                {language === "en"
                  ? "From detailed structural planning to bespoke interior design solutions, we deliver precision-guided engineering designs."
                  : "বিস্তারিত স্ট্রাকচারাল প্ল্যানিং থেকে শুরু করে কাস্টম ইন্টেরিয়র ডিজাইন সমাধান পর্যন্ত, আমরা নিখুঁত ইঞ্জিনিয়ারিং ডিজাইন প্রদান করি।"}
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
              {displayServices.map((service: ServiceType, idx: number) => (
                <div
                  key={service.id || idx}
                  className="capability-card-anim rounded-2xl border border-border bg-card overflow-hidden flex flex-col justify-between text-foreground hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 relative group"
                >
                  <div>
                    {/* Content Panel */}
                    <div className="p-6 lg:p-8 space-y-4">
                      {/* Header info (Icon, Title, Category) */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0 shadow-sm">
                            {getServiceIcon(service.iconName)}
                          </div>
                          <div>
                            <h3 className="font-heading font-extrabold text-lg tracking-tight text-heading group-hover:text-primary transition-colors">
                              {getTranslatedService(service, "title")}
                            </h3>
                          </div>
                        </div>
                        {service.category && (
                          <div className="self-start sm:self-auto">
                            <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 shadow-sm">
                              {service.category}
                            </span>
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-primary font-bold">
                        {service.subtitle || (language === "en" ? "Intelligent Design Solutions" : "ইন্টেলিজেন্ট ডিজাইন সলিউশন")}
                      </p>

                      <p className="text-xs text-muted-foreground leading-relaxed font-sans">
                        {getTranslatedService(service, "description")}
                      </p>

                      {/* Features */}
                      {service.features && service.features.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-4 border-t border-border/60">
                          {service.features.map((feat: string, fIdx: number) => (
                            <div key={fIdx} className="flex items-center gap-2 text-foreground/80">
                              <RiCheckboxCircleLine className="text-primary text-sm shrink-0" />
                              <span className="text-xs font-semibold truncate">{feat}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Workflow */}
                      {service.workflowSteps && service.workflowSteps.length > 0 && (
                        <div className="mt-4 space-y-2">
                          <span className="text-[9px] font-bold text-muted-foreground/60 uppercase tracking-widest block">
                            Workflow
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {service.workflowSteps.map((step: string, sIdx: number) => (
                              <div
                                key={sIdx}
                                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-colors ${
                                  sIdx === 0
                                    ? "bg-primary text-primary-foreground border-primary font-extrabold shadow-sm shadow-primary/20"
                                    : "bg-muted/60 text-muted-foreground border-border"
                                }`}
                              >
                                {sIdx + 1}. {step}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer Link */}
                  <div className="px-6 lg:px-8 pb-6 lg:pb-8 pt-4 border-t border-border/60 flex items-center justify-between">
                    <Link
                      href={`/services/${service.id || idx}`}
                      id={`home-service-learn-${service.id || idx}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary/80 hover:underline cursor-pointer"
                    >
                      {language === "en" ? "Learn More" : "বিস্তারিত জানুন"} <RiArrowRightLine />
                    </Link>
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
                <p className="text-primary text-xs font-semibold uppercase tracking-wider mb-2">{t("home.learnSkills")}</p>
                <h2 className="text-3xl font-bold text-heading">{t("home.featuredCourses")}</h2>
              </div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
              >
                {t("home.viewAllCourses")} <RiArrowRightLine />
              </Link>
            </div>

            {courses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-12 text-center bg-card max-w-lg mx-auto">
                <RiGraduationCapLine className="text-4xl text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-xs text-muted-foreground font-semibold">
                  {language === "en" ? "No active training courses found. Please check back later." : "কোনো সক্রিয় কোর্স খুঁজে পাওয়া যায়নি। অনুগ্রহ করে পরবর্তীতে আবার দেখুন।"}
                </p>
              </div>
            ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((course) => (
                <Link
                  key={course.id}
                  href={`/courses/${course.id}`}
                  className="technical-card group overflow-hidden flex flex-col rounded-md blueprint-corners"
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
                      <span className="px-2.5 py-1 rounded bg-primary/95 text-primary-foreground text-[10px] font-mono font-bold shadow-sm">
                        {formatPrice(course.price)}
                      </span>
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <span className="text-[10px] text-muted-foreground font-mono font-bold uppercase">{course.instructorName || (language === "en" ? "Victory Design & Construction Team" : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন টিম")}</span>
                      <h3 className="font-heading font-bold text-sm text-heading leading-snug group-hover:text-primary transition-colors line-clamp-2">
                        {course.title}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 font-sans">{course.description}</p>
                    </div>
                    <div className="flex items-center justify-between border-t border-border/60 pt-3">
                      <span className="font-mono font-bold text-xs text-heading">{formatPrice(course.price)}</span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-primary font-heading font-bold uppercase tracking-wider">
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
        <section className="section section-surface-1">
          <div className="section-inner">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-primary text-xs font-semibold uppercase tracking-wider mb-2">
                {language === "en" ? "Corporate Alliances" : "আমাদের ক্লায়েন্ট ও অংশীদারগণ"}
              </p>
              <h2 className="text-3xl font-heading font-bold text-heading">
                {language === "en" ? "Supported & Trusted By" : "সমর্থিত ও বিশ্বস্ত সংস্থা সমূহ"}
              </h2>
              <p className="text-sm text-muted-foreground mt-2 font-sans">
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
                {partners.concat(partners).concat(partners).map((partner, idx) => {
                  const Icon = partner.icon;
                  const partnerName = language === "bn" ? partner.nameBn : partner.name;
                  const sectorName = language === "bn" ? partner.sectorBn : partner.sector;

                  return (
                    <div
                      key={idx}
                      className="group flex items-center gap-4 px-5 py-3.5 rounded-2xl border border-border bg-card/90 backdrop-blur-md shadow-xs hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 shrink-0 blueprint-corners cursor-pointer"
                    >
                      <div className="blueprint-corners-inner" />
                      <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 shadow-xs">
                        <Icon className="text-xl" />
                      </div>

                      <div className="space-y-0.5 text-left">
                        <h4 className="font-heading font-extrabold text-xs sm:text-sm text-heading group-hover:text-primary transition-colors">
                          {partnerName}
                        </h4>
                        <span className="inline-block text-[9px] font-mono font-bold uppercase tracking-wider text-muted-foreground group-hover:text-muted-foreground/80">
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

        {/* ── Client Feedbacks (Structured Masonry Design) ───────────────────────────── */}
        <section className="section section-surface-0 relative overflow-hidden">
          {/* Abstract background shapes */}
          <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden opacity-30">
            <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] rounded-full bg-primary/10 blur-[120px]" />
            <div className="absolute top-[40%] -right-[10%] w-[40%] h-[60%] rounded-full bg-secondary/10 blur-[100px]" />
          </div>

          <div className="section-inner relative z-10">
            <div className="max-w-6xl mx-auto space-y-16">
              
              {/* Header */}
              <div className="text-center space-y-4 max-w-2xl mx-auto">
                <span className="inline-block px-4 py-1.5 rounded-full bg-[#E6F7F9] text-[#0089A7] text-[10px] font-heading font-bold uppercase tracking-widest">
                  {language === "en" ? "REAL STORIES, REAL IMPACT" : "বাস্তব গল্প, বাস্তব প্রভাব"}
                </span>
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-heading font-extrabold text-heading">
                  {language === "en" ? (
                    <>Why Clients Trust <span className="text-[#0089A7]">VDCBD</span></>
                  ) : (
                    <>কেন ক্লায়েন্টরা <span className="text-[#0089A7]">VDCBD</span> কে বিশ্বাস করেন</>
                  )}
                </h2>
                <p className="text-sm text-muted-foreground font-sans">
                  {language === "en" 
                    ? "Hear from civil engineers, architects, and design professionals across Bangladesh who are growing with VDCBD." 
                    : "সারাদেশের সিভিল ইঞ্জিনিয়ার, আর্কিটেক্ট এবং ডিজাইন প্রফেশনালদের কাছ থেকে শুনুন যারা VDCBD এর সাথে বেড়ে উঠছেন।"}
                </p>
              </div>

              {/* Masonry Grid */}
              {displayClientFeedbacks.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                  
                  {/* Column 1 */}
                  <div className="flex flex-col gap-6">
                    {[0, 3].map(idx => {
                      const feedback = displayClientFeedbacks[idx];
                      if (!feedback) return null;
                      return (
                        <div key={idx} className="p-6 md:p-8 rounded-2xl bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all">
                          <RiDoubleQuotesL className="text-4xl text-[#7DD3E1] mb-4" />
                          <p className="text-[13px] text-gray-600 leading-relaxed mb-6 font-sans">
                            "{getTranslatedClientFeedback(feedback, "text")}"
                          </p>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-500 text-sm shrink-0">
                              {getTranslatedClientFeedback(feedback, "name").charAt(0)}
                            </div>
                            <div>
                              <h5 className="font-bold text-sm text-gray-900">{getTranslatedClientFeedback(feedback, "name")}</h5>
                              <p className="text-[11px] text-gray-500">{getTranslatedClientFeedback(feedback, "role")}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Column 2 (Staggered) */}
                  <div className="flex flex-col gap-6 lg:mt-16">
                    {[1, 4].map(idx => {
                      const feedback = displayClientFeedbacks[idx];
                      if (!feedback) return null;
                      return (
                        <div key={idx} className="p-6 md:p-8 rounded-2xl bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all">
                          <RiDoubleQuotesL className="text-4xl text-[#7DD3E1] mb-4" />
                          <p className="text-[13px] text-gray-600 leading-relaxed mb-6 font-sans">
                            "{getTranslatedClientFeedback(feedback, "text")}"
                          </p>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-500 text-sm shrink-0">
                              {getTranslatedClientFeedback(feedback, "name").charAt(0)}
                            </div>
                            <div>
                              <h5 className="font-bold text-sm text-gray-900">{getTranslatedClientFeedback(feedback, "name")}</h5>
                              <p className="text-[11px] text-gray-500">{getTranslatedClientFeedback(feedback, "role")}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Column 3 */}
                  <div className="flex flex-col gap-6">
                    {[2, 5].map(idx => {
                      const feedback = displayClientFeedbacks[idx];
                      if (!feedback) return null;
                      return (
                        <div key={idx} className="p-6 md:p-8 rounded-2xl bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all">
                          <RiDoubleQuotesL className="text-4xl text-[#7DD3E1] mb-4" />
                          <p className="text-[13px] text-gray-600 leading-relaxed mb-6 font-sans">
                            "{getTranslatedClientFeedback(feedback, "text")}"
                          </p>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-500 text-sm shrink-0">
                              {getTranslatedClientFeedback(feedback, "name").charAt(0)}
                            </div>
                            <div>
                              <h5 className="font-bold text-sm text-gray-900">{getTranslatedClientFeedback(feedback, "name")}</h5>
                              <p className="text-[11px] text-gray-500">{getTranslatedClientFeedback(feedback, "role")}</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                </div>
              )}
            </div>
          </div>
        </section>

        {/* ── Student Feedbacks Carousel ──────────────────────────────────── */}
        <section className="section section-surface-3">
          <div className="section-inner">
            <div className="space-y-6 max-w-4xl mx-auto">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="font-heading text-lg font-bold text-heading">{t("home.successStories")}</h3>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setStudentFeedbackIdx((prev) => (prev - 1 + displayStudentFeedbacks.length) % displayStudentFeedbacks.length)}
                    className="p-1.5 rounded border border-border hover:bg-muted text-xs transition-all cursor-pointer"
                  >
                    <RiArrowLeftLine />
                  </button>
                  <button
                    onClick={() => setStudentFeedbackIdx((prev) => (prev + 1) % displayStudentFeedbacks.length)}
                    className="p-1.5 rounded border border-border hover:bg-muted text-xs transition-all cursor-pointer"
                  >
                    <RiArrowRightLine />
                  </button>
                </div>
              </div>

              <div className="min-h-[160px] rounded-md border border-border bg-card p-6 relative flex flex-col justify-between blueprint-corners">
                <div className="blueprint-corners-inner" />
                <RiDoubleQuotesL className="text-3xl text-primary/20 absolute top-4 left-4" />
                <p className="text-xs text-muted-foreground leading-relaxed italic pt-4 pl-4 relative z-10 font-sans">
                  {getTranslatedStudentFeedback(displayStudentFeedbacks[studentFeedbackIdx], "text")}
                </p>
                <div className="flex items-center gap-3 border-t border-border/60 pt-4 mt-4">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-xs">
                    {getTranslatedStudentFeedback(displayStudentFeedbacks[studentFeedbackIdx], "name").charAt(0)}
                  </div>
                  <div>
                    <h5 className="font-heading font-bold text-xs text-heading">{getTranslatedStudentFeedback(displayStudentFeedbacks[studentFeedbackIdx], "name")}</h5>
                    <p className="text-[10px] text-muted-foreground font-mono">{getTranslatedStudentFeedback(displayStudentFeedbacks[studentFeedbackIdx], "role")}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── FAQ Section ───────────────────────────────────────────────────── */}
        <section id="faqs" className="section section-surface-3">
          <div className="section-inner text-center space-y-12">
            <div className="space-y-4 max-w-xl mx-auto">
              <span className="inline-block px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-heading font-bold uppercase tracking-wider">
                {language === "en" ? "Common Questions" : "সাধারণ প্রশ্নসমূহ"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-heading font-extrabold tracking-tight text-heading">
                {language === "en" ? "Frequently Asked Questions" : "সচরাচর জিজ্ঞাস্য প্রশ্নাবলী"}
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed font-sans">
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

      </main>
      
      {/* ── Details Modals for Services ────────────────────────────────────── */}
      {selectedService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="rounded-lg border border-border bg-card p-6 md:p-8 space-y-4 shadow-xl w-full max-w-lg animate-in fade-in zoom-in-95 duration-150 relative text-foreground blueprint-corners">
            <div className="blueprint-corners-inner" />
            <button
              onClick={() => setSelectedService(null)}
              className="absolute top-4 right-4 p-2 text-muted-foreground hover:text-foreground rounded hover:bg-muted transition-colors cursor-pointer"
            >
              <RiCloseLine className="text-xl" />
            </button>
            
            <div className="w-12 h-12 rounded bg-primary/10 text-primary flex items-center justify-center font-bold mb-4">
              <RiServiceLine className="text-2xl" />
            </div>

            <h3 className="font-heading font-bold text-base text-heading border-b border-border/85 pb-2">
              {getTranslatedService(selectedService, "title")}
            </h3>
            
            <p className="text-xs text-muted-foreground font-sans leading-relaxed">
              {getTranslatedService(selectedService, "description")}
            </p>
            
            <div className="rounded bg-muted/40 p-4 border border-border/60 text-xs leading-relaxed text-muted-foreground font-sans">
              {getTranslatedService(selectedService, "details")}
            </div>

            <div className="flex justify-end pt-3">
              <button
                onClick={() => setSelectedService(null)}
                className="px-5 py-2.5 rounded bg-primary text-primary-foreground text-xs font-heading font-bold hover:opacity-90 transition-opacity cursor-pointer"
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