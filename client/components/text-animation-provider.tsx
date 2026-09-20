"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * TextAnimationProvider automatically attaches smooth scroll & entrance reveal
 * animations to all section headings, hero titles, subheadings, and lead paragraphs
 * across every page in the application.
 */
export function TextAnimationProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Respect reduced motion preference
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const isExcluded = (el: HTMLElement) => {
      return !!(
        el.closest("nav") ||
        el.closest("header.sticky") ||
        el.closest("header.fixed") ||
        el.closest("[data-lenis-prevent]") ||
        el.closest("button") ||
        el.closest("[role='dialog']") ||
        el.closest(".no-text-anim") ||
        el.closest(".toaster") ||
        el.closest("#ai-chatbot-panel")
      );
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const target = entry.target as HTMLElement;
            target.classList.add("text-revealed");
            observer.unobserve(target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -50px 0px",
      }
    );

    const SELECTOR = "h1, h2, h3, .section-heading, .section-subheading, [data-text-anim]";

    const attachObserver = () => {
      const elements = Array.from(document.querySelectorAll<HTMLElement>(SELECTOR));

      elements.forEach((el) => {
        if (isExcluded(el)) return;

        // Animate the heading itself
        if (!el.classList.contains("text-reveal-init") && !el.classList.contains("text-revealed")) {
          el.classList.add("text-reveal-init");
          observer.observe(el);
        }

        // Animate immediately adjacent subtitle / description paragraph with stagger
        const next = el.nextElementSibling as HTMLElement | null;
        if (
          next &&
          next.tagName === "P" &&
          !isExcluded(next) &&
          !next.classList.contains("text-reveal-init") &&
          !next.classList.contains("text-revealed")
        ) {
          next.classList.add("text-reveal-init", "text-reveal-stagger");
          observer.observe(next);
        }
      });
    };

    // Run immediately and after a short delay for dynamic content
    attachObserver();
    const timer = setTimeout(attachObserver, 150);

    // Watch for DOM mutations (e.g. client-rendered components, React Query queries)
    const mutationObserver = new MutationObserver(() => {
      attachObserver();
    });

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      clearTimeout(timer);
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [pathname]);

  return <>{children}</>;
}
