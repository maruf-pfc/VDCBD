"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  RiDoubleQuotesL,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiStarFill,
} from "react-icons/ri";

export interface TestimonialItem {
  name: string;
  role: string;
  text: string;
}

interface OrbitingTestimonialsProps {
  testimonials: TestimonialItem[];
  language: "en" | "bn";
  getTranslatedFeedback: (
    feedback: TestimonialItem,
    key: "name" | "role" | "text"
  ) => string;
}

export default function OrbitingTestimonials({
  testimonials,
  language,
  getTranslatedFeedback,
}: OrbitingTestimonialsProps) {
  // Ensure we have exactly 5 cards for the 5-point circular orbit
  const cards = testimonials.slice(0, 5);

  const containerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const angleRef = useRef<number>(0);
  const lastTimeRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const targetAngleRef = useRef<number | null>(null);

  // Desktop 3D state
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [hoveredCardIdx, setHoveredCardIdx] = useState<number | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Mobile / Tablet slider state
  const [mobileIdx, setMobileIdx] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  // Responsive orbital dimensions for desktop
  const [radius, setRadius] = useState({ rx: 460, ry: 215, cardWidth: 310 });

  // Update orbital radius on screen resize
  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      if (w >= 1280) {
        setRadius({ rx: 460, ry: 215, cardWidth: 310 });
      } else if (w >= 1024) {
        setRadius({ rx: 390, ry: 195, cardWidth: 290 });
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Check prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);

    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  // Mobile Auto-Advance Carousel (pause when hovered/touched)
  useEffect(() => {
    if (cards.length <= 1) return;
    const interval = setInterval(() => {
      setMobileIdx((prev) => (prev + 1) % cards.length);
    }, 4500);

    return () => clearInterval(interval);
  }, [cards.length]);

  // Touch handlers for mobile swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    if (deltaX > 40) {
      // Swiped right -> Previous
      setMobileIdx((prev) => (prev - 1 + cards.length) % cards.length);
    } else if (deltaX < -40) {
      // Swiped left -> Next
      setMobileIdx((prev) => (prev + 1) % cards.length);
    }
    touchStartXRef.current = null;
  };

  // Smoothly rotate the wheel to place card `index` at the front-bottom (phi = pi/2)
  const rotateToCard = useCallback((targetIdx: number) => {
    const desiredAngle = Math.PI / 2 - (targetIdx * 2 * Math.PI) / 5;

    if (prefersReducedMotion) {
      angleRef.current = desiredAngle;
      setActiveIndex(targetIdx);
      targetAngleRef.current = null;
      return;
    }

    const currentAngle = angleRef.current;
    let diff = (desiredAngle - currentAngle) % (2 * Math.PI);
    if (diff > Math.PI) diff -= 2 * Math.PI;
    if (diff < -Math.PI) diff += 2 * Math.PI;

    targetAngleRef.current = currentAngle + diff;
    setActiveIndex(targetIdx);
  }, [prefersReducedMotion]);

  // GPU-accelerated continuous circular orbit animation loop (desktop only)
  useEffect(() => {
    let prevActive = -1;

    const render = (time: number) => {
      // Skip running 3D math on mobile/tablet view (< 1024px) for performance
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        rafIdRef.current = requestAnimationFrame(render);
        return;
      }

      if (lastTimeRef.current === null) {
        lastTimeRef.current = time;
      }
      const delta = time - lastTimeRef.current;
      lastTimeRef.current = time;

      // Handle animated target angle tween if user clicked a dot or card
      if (targetAngleRef.current !== null) {
        const diff = targetAngleRef.current - angleRef.current;
        if (Math.abs(diff) < 0.005) {
          angleRef.current = targetAngleRef.current;
          targetAngleRef.current = null;
        } else {
          // Smooth ease-out interpolation
          angleRef.current += diff * 0.08;
        }
      } else if (!isHovered && !prefersReducedMotion) {
        // Continuous slow elegant rotation: ~15 seconds per 360° rotation
        const speed = (2 * Math.PI) / 15000;
        angleRef.current += speed * delta;
      }

      const angle = angleRef.current;
      const count = cards.length;
      let maxDepth = -Infinity;
      let currentFrontIdx = 0;

      for (let i = 0; i < count; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        // Position on circumference
        const phi = angle + (i * 2 * Math.PI) / count;
        const sin = Math.sin(phi);
        const cos = Math.cos(phi);

        // Depth factor d: 0 at top-back (behind), 1 at bottom-front (foreground)
        const d = (sin + 1) / 2;

        if (d > maxDepth) {
          maxDepth = d;
          currentFrontIdx = i;
        }

        const x = cos * radius.rx;
        let y = sin * radius.ry;

        // Depth scaling: front card is larger and prominent, back cards are smaller
        let scale = 0.78 + 0.27 * d;
        let opacity = 0.38 + 0.62 * d;
        const blur = (1 - d) * 1.8;

        // Stationary center heading is at z-index: 15
        let zIndex = Math.round(5 + d * 25);

        // Subtle lift & highlight if currently hovered
        if (hoveredCardIdx === i) {
          y -= 8;
          scale *= 1.04;
          zIndex = 50;
          opacity = 1;
        }

        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.filter = blur > 0.15 ? `blur(${blur.toFixed(1)}px)` : "none";
        el.style.zIndex = `${zIndex}`;
      }

      // Update active index state only when front card changes
      if (currentFrontIdx !== prevActive) {
        prevActive = currentFrontIdx;
        setActiveIndex(currentFrontIdx);
      }

      rafIdRef.current = requestAnimationFrame(render);
    };

    rafIdRef.current = requestAnimationFrame(render);

    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, [cards.length, isHovered, hoveredCardIdx, prefersReducedMotion, radius]);

  return (
    <div className="relative w-full overflow-hidden select-none py-4">
      
      {/* ── Mobile & Tablet Dedicated Responsive View (< 1024px) ───────────── */}
      <div className="block lg:hidden px-3 sm:px-6">
        {/* Header positioned cleanly at the top without collision */}
        <div className="text-center space-y-3 mb-8 max-w-lg mx-auto">
          <span className="inline-block px-3 py-1 rounded-full bg-[#E6F7F9] dark:bg-[#0089A7]/15 text-[#0089A7] dark:text-[#7DD3E1] text-xs font-mono font-bold uppercase tracking-wider border border-[#7DD3E1]/30 shadow-2xs">
            {language === "en" ? "Client Stories" : "ক্লায়েন্ট গল্প"}
          </span>
          <h2 className="text-2xl sm:text-3xl font-heading font-bold text-heading tracking-tight leading-tight text-balance">
            {language === "en" ? (
              <>Why Clients Trust <span className="text-[#0089A7] dark:text-[#7DD3E1]">VDCBD</span></>
            ) : (
              <>কেন ক্লায়েন্টরা <span className="text-[#0089A7] dark:text-[#7DD3E1]">VDCBD</span> কে বিশ্বাস করেন</>
            )}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground font-sans max-w-sm mx-auto leading-relaxed">
            {language === "en" 
              ? "Trusted by engineers & architects nationwide." 
              : "দেশব্যাপী প্রকৌশলী ও স্থপতিদের নির্ভরযোগ্য পছন্দ।"}
          </p>
        </div>

        {/* Carousel with Navigation Arrows & Swipe Support */}
        <div
          className="relative max-w-3xl mx-auto"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Previous Arrow */}
          <button
            onClick={() => setMobileIdx((prev) => (prev - 1 + cards.length) % cards.length)}
            aria-label="Previous testimonial"
            className="absolute -left-2 sm:-left-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-card border border-border shadow-md hover:bg-muted flex items-center justify-center text-foreground transition-all cursor-pointer"
          >
            <RiArrowLeftSLine className="text-xl sm:text-2xl" />
          </button>

          {/* Next Arrow */}
          <button
            onClick={() => setMobileIdx((prev) => (prev + 1) % cards.length)}
            aria-label="Next testimonial"
            className="absolute -right-2 sm:-right-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-card border border-border shadow-md hover:bg-muted flex items-center justify-center text-foreground transition-all cursor-pointer"
          >
            <RiArrowRightSLine className="text-xl sm:text-2xl" />
          </button>

          {/* Cards: 1 Column on Mobile (< 768px), 2 Columns on Tablet (>= 768px) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 px-8 sm:px-10 items-stretch">
            {[0, 1].map((offset) => {
              const idx = (mobileIdx + offset) % cards.length;
              const feedback = cards[idx];
              if (!feedback) return null;

              return (
                <div
                  key={idx}
                  className={`p-5 sm:p-6 rounded-3xl bg-card border border-border shadow-sm hover:border-[#7DD3E1]/70 transition-all duration-300 flex flex-col justify-between ${
                    offset === 1 ? "hidden md:flex" : "flex"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <RiDoubleQuotesL className="text-2xl text-[#0089A7] dark:text-[#7DD3E1]" />
                      <div className="flex gap-1 text-amber-400">
                        {[...Array(5)].map((_, i) => (
                          <RiStarFill key={i} className="text-xs" />
                        ))}
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed mb-4 font-sans line-clamp-4">
                      "{getTranslatedFeedback(feedback, "text")}"
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-3 border-t border-border/70">
                    <div className="w-9 h-9 rounded-full bg-[#E6F7F9] dark:bg-[#0089A7]/20 text-[#0089A7] dark:text-[#7DD3E1] border border-[#7DD3E1]/40 flex items-center justify-center font-bold text-xs shrink-0">
                      {getTranslatedFeedback(feedback, "name").charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-heading font-bold text-sm text-heading truncate">
                        {getTranslatedFeedback(feedback, "name")}
                      </h4>
                      <p className="text-xs text-muted-foreground truncate">
                        {getTranslatedFeedback(feedback, "role")}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dots Pagination */}
          <div className="flex items-center justify-center gap-1.5 pt-6">
            {cards.map((_, dotIdx) => {
              const isActive = mobileIdx === dotIdx;
              return (
                <button
                  key={dotIdx}
                  onClick={() => setMobileIdx(dotIdx)}
                  aria-label={`Jump to review ${dotIdx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    isActive
                      ? "w-6 bg-[#0089A7] shadow-xs"
                      : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Desktop 3D Circular Orbiting View (>= 1024px) ─────────────────── */}
      <div
        ref={containerRef}
        className="hidden lg:block relative w-full"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setHoveredCardIdx(null);
        }}
      >
        {/* 3D Orbiting Stage */}
        <div className="relative w-full h-[660px] xl:h-[680px] flex items-center justify-center">
          
          {/* Stationary Center Header */}
          <div className="absolute z-15 pointer-events-auto text-center space-y-2.5 max-w-md mx-auto px-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#E6F7F9] dark:bg-[#0089A7]/15 text-[#0089A7] dark:text-[#7DD3E1] text-xs font-mono font-bold uppercase tracking-wider border border-[#7DD3E1]/30 shadow-2xs">
              {language === "en" ? "Client Stories" : "ক্লায়েন্ট গল্প"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-heading font-bold text-heading tracking-tight leading-tight text-balance">
              {language === "en" ? (
                <>Why Clients Trust <span className="text-[#0089A7] dark:text-[#7DD3E1]">VDCBD</span></>
              ) : (
                <>কেন ক্লায়েন্টরা <span className="text-[#0089A7] dark:text-[#7DD3E1]">VDCBD</span> কে বিশ্বাস করেন</>
              )}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground font-sans max-w-[280px] sm:max-w-xs mx-auto leading-relaxed">
              {language === "en" 
                ? "Trusted by engineers & architects nationwide." 
                : "দেশব্যাপী প্রকৌশলী ও স্থপতিদের নির্ভরযোগ্য পছন্দ।"}
            </p>
          </div>

          {/* 5 Orbiting Testimonial Cards */}
          {cards.map((feedback, idx) => {
            const isFront = activeIndex === idx;
            const isCardHovered = hoveredCardIdx === idx;

            return (
              <div
                key={idx}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                style={{ width: `${radius.cardWidth}px` }}
                onMouseEnter={() => setHoveredCardIdx(idx)}
                onMouseLeave={() => setHoveredCardIdx(null)}
                onClick={() => rotateToCard(idx)}
                className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 p-5 rounded-2xl bg-card border cursor-pointer group will-change-transform transition-[border-color,box-shadow] duration-300 ${
                  isFront || isCardHovered
                    ? "border-[#7DD3E1] shadow-[0_16px_36px_rgba(0,137,167,0.16)] dark:shadow-[0_16px_36px_rgba(0,0,0,0.5)]"
                    : "border-border shadow-[0_8px_24px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)] hover:border-[#7DD3E1]/60"
                }`}
              >
                {/* Header: Quote & Stars */}
                <div className="flex items-center justify-between mb-2">
                  <RiDoubleQuotesL
                    className={`text-2xl transition-colors duration-300 ${
                      isFront || isCardHovered ? "text-[#0089A7] dark:text-[#7DD3E1]" : "text-[#7DD3E1]/70"
                    }`}
                  />
                  <div className="flex gap-0.5 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <RiStarFill key={i} className="text-[10px]" />
                    ))}
                  </div>
                </div>

                {/* Feedback Body */}
                <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed mb-3.5 font-sans line-clamp-3">
                  "{getTranslatedFeedback(feedback, "text")}"
                </p>

                {/* Client Profile */}
                <div className="flex items-center gap-2.5 pt-2.5 border-t border-border/60">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition-colors duration-300 ${
                      isFront || isCardHovered
                        ? "bg-[#E6F7F9] dark:bg-[#0089A7]/20 text-[#0089A7] dark:text-[#7DD3E1] border border-[#7DD3E1]/50"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {getTranslatedFeedback(feedback, "name").charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <h5 className="font-heading font-bold text-sm text-heading truncate group-hover:text-[#0089A7] dark:group-hover:text-[#7DD3E1] transition-colors">
                      {getTranslatedFeedback(feedback, "name")}
                    </h5>
                    <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                      {getTranslatedFeedback(feedback, "role")}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pagination Dots */}
        <div className="flex items-center justify-center gap-2 pt-2">
          {cards.map((_, dotIdx) => {
            const isActive = activeIndex === dotIdx;
            return (
              <button
                key={dotIdx}
                onClick={() => rotateToCard(dotIdx)}
                aria-label={`Rotate to testimonial ${dotIdx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-500 ease-out cursor-pointer ${
                  isActive
                    ? "w-7 bg-[#0089A7] shadow-2xs"
                    : "w-1.5 bg-[#D1E5E9] dark:bg-muted-foreground/30 hover:bg-[#A3D0D8]"
                }`}
              />
            );
          })}
        </div>
      </div>

    </div>
  );
}
