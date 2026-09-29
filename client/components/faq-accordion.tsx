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

  const faqList = dbFaqs.map(f => ({ question: f.question, answer: f.answer }));

  if (!dbFaqs || dbFaqs.length === 0) {
    return null;
  }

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
