"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { faqService } from "@/services/faq.service";
import { useTranslation } from "@/hooks/useTranslation";
import { RiArrowDownSLine, RiQuestionLine } from "react-icons/ri";
import type { FaqResponseDto } from "@/types";

export function FaqAccordion() {
  const { language } = useTranslation();
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  const { data } = useQuery({
    queryKey: ["faqs"],
    queryFn: () => faqService.getAll(true),
  });

  const dbFaqs: FaqResponseDto[] = data?.data ?? [];

  const fallbackFaqs = [
    {
      question:
        language === "en"
          ? "What services does Victory Design & Construction offer?"
          : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন কী কী সেবা প্রদান করে?",
      answer:
        language === "en"
          ? "We offer a wide range of engineering and construction solutions, including architectural design, structural engineering & analysis, MEP coordination, interior design, quantity takeoff, and project supervision."
          : "আমরা আর্কিটেকচারাল ডিজাইন, স্ট্রাকচারাল ইঞ্জিনিয়ারিং ও অ্যানালাইসিস, এমইপি কোঅর্ডিনেশন, ইন্টেরিয়র ডিজাইন, কোয়ান্টিটি টেকঅফ এবং প্রজেক্ট সুপারভিশনসহ নানাবিধ ইঞ্জিনিয়ারিং সেবা প্রদান করি।",
    },
    {
      question:
        language === "en"
          ? "Do you comply with Bangladesh National Building Code (BNBC)?"
          : "আপনারা কি বাংলাদেশ ন্যাশনাল বিল্ডিং কোড (BNBC) মেনে চলেন?",
      answer:
        language === "en"
          ? "Yes, absolutely. All our structural designs, architectural layouts, and engineering calculations are strictly compliant with the latest BNBC codes and municipal guidelines to ensure ultimate safety and approval."
          : "হ্যাঁ, অবশ্যই। আমাদের সকল স্ট্রাকচারাল ডিজাইন, আর্কিটেকচারাল লেআউট এবং ইঞ্জিনিয়ারিং ক্যালকুলেশনস নিরাপত্তার স্বার্থে সর্বশেষ BNBC কোড ও পৌরসভা গাইডলাইন মেনে করা হয়।",
    },
    {
      question:
        language === "en"
          ? "Can I get a custom interior design package for my space?"
          : "আমি কি আমার স্পেসের জন্য কাস্টম ইন্টেরিয়র ডিজাইন প্যাকেজ পেতে পারি?",
      answer:
        language === "en"
          ? "Yes! We specialize in custom luxury interior design for both residential and commercial spaces. Our design package includes detailed 2D layouts, 3D renderings, and material specifications suited to your budget."
          : "হ্যাঁ! আমরা আবাসিক এবং বাণিজ্যিক উভয় স্পেসের জন্য কাস্টম লাক্সারি ইন্টেরিয়র ডিজাইনে পারদর্শী। আমাদের ডিজাইন প্যাকেজে ২ডি লেআউট, ৩ডি রেন্ডারিং এবং বাজেট অনুযায়ী ম্যাটেরিয়াল ডিটেইলিং অন্তর্ভুক্ত।",
    },
    {
      question:
        language === "en"
          ? "How do we get started with a new construction project?"
          : "একটি নতুন নির্মাণ কাজ শুরু করতে আমাদের কী করা প্রয়োজন?",
      answer:
        language === "en"
          ? "You can schedule a consultation with our engineers directly via our contact page. We will assess your requirements, conduct a site survey, and prepare a detailed cost estimation and project blueprint for you."
          : "আপনি আমাদের কন্টাক্ট পেজের মাধ্যমে সরাসরি আমাদের ইঞ্জিনিয়ারদের সাথে একটি সেশন সিডিউল করতে পারেন। আমরা আপনার চাহিদা পর্যালোচনা করে বিস্তারিত এস্টিমেশন ও ব্লুপ্রিন্ট প্রস্তুত করব।",
    },
  ];

  const faqList =
    dbFaqs.length > 0
      ? dbFaqs.map((f) => ({ question: f.question, answer: f.answer }))
      : fallbackFaqs;

  const toggle = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {faqList.map((faq, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={idx}
            className="rounded-2xl border border-border bg-card overflow-hidden transition-[border-color,box-shadow] duration-200 ease-out shadow-sm hover:border-primary/30"
          >
            {/* Header / Trigger */}
            <button
              onClick={() => toggle(idx)}
              className="w-full flex items-center justify-between p-5 text-left font-heading font-semibold text-sm sm:text-base text-heading hover:text-primary transition-colors cursor-pointer select-none active:scale-[0.98]"
            >
              <div className="flex items-center gap-3 pr-4">
                <RiQuestionLine className="text-lg text-primary shrink-0" />
                <span>{faq.question}</span>
              </div>
              <RiArrowDownSLine
                className={`text-lg text-muted-foreground shrink-0 transition-transform duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  isOpen ? "rotate-180 text-primary" : ""
                }`}
              />
            </button>

            {/* Answer Content - Grid Height Animation */}
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] overflow-hidden ${
                isOpen ? "grid-rows-[1fr] opacity-100 border-t border-border/60" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <div className="p-5 text-sm text-muted-foreground leading-relaxed font-sans bg-muted/10">
                  {faq.answer}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
