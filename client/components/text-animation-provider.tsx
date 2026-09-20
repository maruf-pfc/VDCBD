"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * TextAnimationProvider automatically attaches smooth entrance reveal animations
 * to section headings, hero titles, badges, and subheadings across all pages,
 * and handles on-scroll reveals as the user navigates down the page.
 */
export function TextAnimationProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Respect user's reduced motion preference
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      document.documentElement.classList.remove("has-anim-engine");
      return;
    }

    document.documentElement.classList.add("has-anim-engine");

    const isExcluded = (el: HTMLElement) => {
      return !!(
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
    };

    const SELECTOR = "h1, h2, h3, .section-heading, .section-subheading, .section-badge, .technical-card, .service-card, [data-text-anim], [data-animate]";

    // IntersectionObserver for below-the-fold elements
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const target = entry.target as HTMLElement;
            target.classList.add("is-revealed", "text-revealed");
            observer.unobserve(target);
          }
        });
      },
      {
        threshold: 0.05,
        rootMargin: "0px 0px 50px 0px",
      }
    );

    const initAnimations = () => {
      const windowHeight = window.innerHeight || document.documentElement.clientHeight;
      const elements = Array.from(document.querySelectorAll<HTMLElement>(SELECTOR));

      const inViewportQueue: HTMLElement[] = [];

      elements.forEach((el) => {
        if (isExcluded(el)) return;
        if (el.classList.contains("reveal-pending") || el.classList.contains("is-revealed")) return;

        el.classList.add("reveal-pending");

        if (el.tagName === "H1" || el.classList.contains("hero-title")) {
          el.classList.add("reveal-hero");
        } else if (el.classList.contains("section-badge")) {
          el.classList.add("reveal-badge");
        } else if (el.classList.contains("section-subheading")) {
          el.classList.add("reveal-stagger-1");
        }

        const rect = el.getBoundingClientRect();

        if (rect.bottom < 0) {
          // Already scrolled past (e.g. reload when scrolled down)
          el.classList.add("is-revealed", "text-revealed");
        } else if (rect.top <= windowHeight) {
          // In the current viewport on page load/navigation: queue for staggered entrance reveal
          inViewportQueue.push(el);
        } else {
          // Below the viewport fold: observe for on-scroll reveal
          observer.observe(el);
        }
      });

      // Animate in-viewport elements with an eye-blessing staggered entrance
      if (inViewportQueue.length > 0) {
        inViewportQueue.forEach((el, index) => {
          setTimeout(() => {
            el.classList.add("is-revealed", "text-revealed");
          }, 30 + index * 80);
        });
      }
    };

    // Run after a short settle so page content has mounted on route transition
    const initTimer = setTimeout(initAnimations, 120);

    // Watch for dynamic DOM additions
    const mutationObserver = new MutationObserver(() => {
      initAnimations();
    });

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      clearTimeout(initTimer);
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [pathname]);

  return <>{children}</>;
}
