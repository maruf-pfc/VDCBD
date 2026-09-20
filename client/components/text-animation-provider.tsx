"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";

export function TextAnimationProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      document.documentElement.classList.remove("has-anim-engine");
      return;
    }

    document.documentElement.classList.add("has-anim-engine");

    const isExcluded = (el: HTMLElement) =>
      !!(
        el.closest("nav") ||
        el.closest("header") ||
        el.closest("footer") ||
        el.closest("button") ||
        el.closest("form") ||
        el.closest("table") ||
        el.closest("[role='dialog']") ||
        el.closest("[role='menu']") ||
        el.closest(".no-text-anim") ||
        el.closest(".toaster") ||
        el.closest("#ai-chatbot-panel") ||
        el.closest(".partner-slider-track") ||
        el.closest(".swiper") ||
        el.closest("[data-lenis-prevent]")
      );

    const CARD_SELECTOR =
      ".technical-card, .service-card, .capability-card, .capability-card-anim, [data-animate='card']";
    const TEXT_SELECTOR =
      "h1, h2, h3, .section-heading, .section-subheading, .section-label, .section-badge, [data-text-anim], [data-animate='text']";

    const revealEl = (el: HTMLElement) => el.classList.add("is-revealed", "text-revealed");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealEl(entry.target as HTMLElement);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -20px 0px" }
    );

    const tagElement = (el: HTMLElement, windowH: number): "viewport" | "above" | "below" => {
      if (el.classList.contains("reveal-pending") || el.classList.contains("is-revealed")) return "above";

      el.classList.add("reveal-pending");

      if (el.tagName === "H1" || el.classList.contains("hero-title")) {
        el.classList.add("reveal-hero");
      } else if (el.classList.contains("section-badge") || el.classList.contains("section-label")) {
        el.classList.add("reveal-badge");
      } else if (el.classList.contains("section-subheading")) {
        el.classList.add("reveal-stagger-1");
      }

      if (
        el.classList.contains("technical-card") ||
        el.classList.contains("service-card") ||
        el.classList.contains("capability-card") ||
        el.dataset.animate === "card"
      ) {
        el.classList.add("reveal-card");
      }

      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0) return "above";
      if (rect.top <= windowH) return "viewport";
      return "below";
    };

    const initAnimations = () => {
      const windowH = window.innerHeight || document.documentElement.clientHeight;
      const allElements = [
        ...Array.from(document.querySelectorAll<HTMLElement>(TEXT_SELECTOR)),
        ...Array.from(document.querySelectorAll<HTMLElement>(CARD_SELECTOR)),
      ];
      const inViewport: HTMLElement[] = [];

      allElements.forEach((el) => {
        if (isExcluded(el)) return;
        const pos = tagElement(el, windowH);
        if (pos === "viewport") inViewport.push(el);
        else if (pos === "below") observer.observe(el);
      });

      inViewport.forEach((el, i) => setTimeout(() => revealEl(el), 200 + i * 80));
    };

    const timer = setTimeout(initAnimations, 30);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [pathname]);

  return <>{children}</>;
}
