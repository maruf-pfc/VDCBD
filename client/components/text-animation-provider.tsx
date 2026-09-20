"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * TextAnimationProvider automatically attaches smooth scroll & entrance reveal
 * animations to section headings, hero titles, and subheadings across all pages.
 * 
 * Built with professional fail-safe mechanisms:
 * 1. Never hides text that is already inside or near the viewport on load or reload.
 * 2. Hard safety timer ensures no element can ever remain invisible.
 * 3. Does not disrupt responsive layouts, forms, buttons, or mobile cards.
 * 4. Respects prefers-reduced-motion.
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
        rootMargin: "0px 0px 80px 0px",
      }
    );

    const SELECTOR = "h1, h2, h3, .section-heading, [data-text-anim]";

    const scanAndAttach = () => {
      const windowHeight = window.innerHeight || document.documentElement.clientHeight;
      const elements = Array.from(document.querySelectorAll<HTMLElement>(SELECTOR));

      elements.forEach((el) => {
        if (isExcluded(el)) return;

        // Skip if already processed
        if (el.classList.contains("reveal-pending") || el.classList.contains("is-revealed")) {
          return;
        }

        const rect = el.getBoundingClientRect();
        const isInOrNearViewport = rect.top < windowHeight + 40 && rect.bottom > -40;

        if (isInOrNearViewport) {
          // Immediately mark visible so page load / reload never flashes blank text
          el.classList.add("reveal-pending", "is-revealed", "text-revealed");
        } else {
          // Strictly below viewport fold — prime for entrance scroll animation
          el.classList.add("reveal-pending");
          if (el.tagName === "H1" || el.classList.contains("hero-title")) {
            el.classList.add("reveal-hero");
          }
          observer.observe(el);
        }

        // Check if there is an adjacent section-subheading to stagger
        const next = el.nextElementSibling as HTMLElement | null;
        if (
          next &&
          (next.classList.contains("section-subheading") || next.hasAttribute("data-text-subheading")) &&
          !isExcluded(next) &&
          !next.classList.contains("reveal-pending") &&
          !next.classList.contains("is-revealed")
        ) {
          const nextRect = next.getBoundingClientRect();
          const nextInView = nextRect.top < windowHeight + 40 && nextRect.bottom > -40;

          if (nextInView) {
            next.classList.add("reveal-pending", "is-revealed", "text-revealed");
          } else {
            next.classList.add("reveal-pending", "reveal-stagger-1");
            observer.observe(next);
          }
        }
      });
    };

    // Run scan immediately and once after short layout settle
    scanAndAttach();
    const settleTimer = setTimeout(scanAndAttach, 100);

    // Hard safety timer: absolutely guarantees every primed element becomes visible
    const safetyTimer = setTimeout(() => {
      document.querySelectorAll<HTMLElement>(".reveal-pending:not(.is-revealed)").forEach((el) => {
        el.classList.add("is-revealed", "text-revealed");
      });
    }, 1000);

    // Watch for dynamic DOM additions
    const mutationObserver = new MutationObserver(() => {
      scanAndAttach();
    });

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      clearTimeout(settleTimer);
      clearTimeout(safetyTimer);
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [pathname]);

  return <>{children}</>;
}
