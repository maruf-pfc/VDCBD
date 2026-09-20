"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * TextAnimationProvider
 *
 * Handles two jobs:
 *  1. Scroll-to-top on every SPA navigation (fixes bottom-to-top flash).
 *  2. Smooth staggered entrance + IntersectionObserver scroll reveals for
 *     headings, badges, cards, and any element tagged [data-animate].
 *
 * Design notes (web-animation-design aligned):
 *  - Only transform + opacity are animated (no layout thrashing).
 *  - MutationObserver deliberately omitted: it fires during React's render
 *    pass and bypasses stagger delays, causing instant animations.
 *  - Viewport elements stagger at 200ms base + 80ms/item so the user
 *    perceives a graceful cascade, never a flash.
 *  - Cards use a separate reveal-card rule (scale + Y) vs headings (Y only).
 */
export function TextAnimationProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // ── 1. Scroll to top on every route change ────────────────────────────────
  useEffect(() => {
    // "instant" skips the smooth scroll animation so the page just appears at top
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  // ── 2. Reveal animation engine ────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Respect the OS/browser reduced-motion preference
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      document.documentElement.classList.remove("has-anim-engine");
      return;
    }

    document.documentElement.classList.add("has-anim-engine");

    // Elements inside these containers are excluded from animation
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

    // Card selectors get the scale+Y reveal; text selectors get Y-only.
    const CARD_SELECTOR =
      ".technical-card, .service-card, .capability-card, .capability-card-anim, [data-animate='card']";
    const TEXT_SELECTOR =
      "h1, h2, h3, .section-heading, .section-subheading, .section-label, .section-badge, [data-text-anim], [data-animate='text']";

    // ── IntersectionObserver for below-fold elements ──────────────────────
    const revealOnScroll = (el: HTMLElement) => {
      el.classList.add("is-revealed", "text-revealed");
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealOnScroll(entry.target as HTMLElement);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -20px 0px" }
    );

    // ── Tag one element, classify it, return whether it's in viewport ──────
    const tagElement = (el: HTMLElement, windowH: number): "viewport" | "above" | "below" => {
      if (el.classList.contains("reveal-pending") || el.classList.contains("is-revealed")) {
        return "above"; // already processed
      }

      el.classList.add("reveal-pending");

      // Classify text variants
      if (el.tagName === "H1" || el.classList.contains("hero-title")) {
        el.classList.add("reveal-hero");
      } else if (
        el.classList.contains("section-badge") ||
        el.classList.contains("section-label")
      ) {
        el.classList.add("reveal-badge");
      } else if (el.classList.contains("section-subheading")) {
        el.classList.add("reveal-stagger-1");
      }

      // Card elements get a separate CSS class for the scale variant
      if (el.classList.contains("technical-card") || el.classList.contains("service-card") || el.classList.contains("capability-card") || el.dataset.animate === "card") {
        el.classList.add("reveal-card");
      }

      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0) return "above";
      if (rect.top <= windowH) return "viewport";
      return "below";
    };

    // ── Main init: called once per route after a settle delay ─────────────
    const initAnimations = () => {
      const windowH = window.innerHeight || document.documentElement.clientHeight;

      const allElements = [
        ...Array.from(document.querySelectorAll<HTMLElement>(TEXT_SELECTOR)),
        ...Array.from(document.querySelectorAll<HTMLElement>(CARD_SELECTOR)),
      ];

      const inViewport: HTMLElement[] = [];

      allElements.forEach((el) => {
        if (isExcluded(el)) return;
        const position = tagElement(el, windowH);
        if (position === "viewport") inViewport.push(el);
        else if (position === "below") observer.observe(el);
        // "above" → already revealed, skip
      });

      // Stagger viewport elements: 200ms base + 80ms/item
      // This gives a clear, eye-blessing cascade without feeling sluggish
      inViewport.forEach((el, i) => {
        setTimeout(() => revealOnScroll(el), 200 + i * 80);
      });
    };

    // Settle delay: just enough for React to flush its render commit.
    // Short so the instant-hide (opacity 0) happens before the eye can register it.
    // The visible stagger starts at 200ms anyway, so there's still a clear entrance.
    const timer = setTimeout(initAnimations, 30);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [pathname]);

  return <>{children}</>;
}
