"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { RiDoubleQuotesL } from "react-icons/ri";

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

  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [hoveredCardIdx, setHoveredCardIdx] = useState<number | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Responsive orbital dimensions with generous vertical clearance
  const [radius, setRadius] = useState({ rx: 460, ry: 215, cardWidth: 310 });

  // Update orbital radius on screen resize
  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      if (w >= 1280) {
        setRadius({ rx: 460, ry: 215, cardWidth: 310 });
      } else if (w >= 1024) {
        setRadius({ rx: 380, ry: 195, cardWidth: 290 });
      } else if (w >= 768) {
        setRadius({ rx: 280, ry: 175, cardWidth: 270 });
      } else if (w >= 480) {
        setRadius({ rx: 160, ry: 180, cardWidth: 240 });
      } else {
        setRadius({ rx: 75, ry: 185, cardWidth: 220 });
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

  // GPU-accelerated continuous circular orbit animation loop
  useEffect(() => {
    let prevActive = -1;

    const render = (time: number) => {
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
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden select-none py-2"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setHoveredCardIdx(null);
      }}
    >
      {/* 3D Orbiting Stage Container with generous height for clear clearance */}
      <div className="relative w-full h-[620px] sm:h-[650px] lg:h-[680px] flex items-center justify-center">
        
        {/* Stationary Center Header: Small, Minimal, Professional & Compact (Z-Index: 15) */}
        <div className="absolute z-15 pointer-events-auto text-center space-y-2 max-w-sm mx-auto px-4">
          <span className="inline-block px-3 py-1 rounded-full bg-[#E6F7F9] text-[#0089A7] text-[9px] font-heading font-bold uppercase tracking-widest border border-[#7DD3E1]/30 shadow-2xs">
            {language === "en" ? "Client Stories" : "ক্লায়েন্ট গল্প"}
          </span>
          <h2 className="text-xl sm:text-2xl lg:text-[26px] font-heading font-extrabold text-heading tracking-tight leading-snug">
            {language === "en" ? (
              <>Why Clients Trust <span className="text-[#0089A7]">VDCBD</span></>
            ) : (
              <>কেন ক্লায়েন্টরা <span className="text-[#0089A7]">VDCBD</span> কে বিশ্বাস করেন</>
            )}
          </h2>
          <p className="text-[11px] sm:text-xs text-muted-foreground font-sans max-w-[260px] sm:max-w-[280px] mx-auto leading-relaxed">
            {language === "en" 
              ? "Trusted by engineers & architects nationwide." 
              : "দেশব্যাপী প্রকৌশলী ও স্থপতিদের নির্ভরযোগ্য পছন্দ।"}
          </p>
        </div>

        {/* 5 Orbiting Testimonial Cards: Sleek, compact & professional */}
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
              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 p-4 sm:p-5 rounded-2xl bg-white shadow-[0_8px_28px_rgba(0,0,0,0.05)] border cursor-pointer group will-change-transform transition-[border-color,box-shadow] duration-300 ${
                isFront || isCardHovered
                  ? "border-[#7DD3E1] shadow-[0_16px_36px_rgba(0,137,167,0.14)]"
                  : "border-gray-100 hover:border-[#7DD3E1]/60"
              }`}
            >
              {/* Quote Icon */}
              <RiDoubleQuotesL
                className={`text-2xl sm:text-3xl mb-2 transition-colors duration-300 ${
                  isFront || isCardHovered ? "text-[#0089A7]" : "text-[#7DD3E1]"
                }`}
              />

              {/* Feedback Body */}
              <p className="text-[12px] text-gray-600 leading-relaxed mb-3.5 font-sans line-clamp-3">
                "{getTranslatedFeedback(feedback, "text")}"
              </p>

              {/* Client Profile */}
              <div className="flex items-center gap-2.5 pt-2 border-t border-gray-100/70">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition-colors duration-300 ${
                    isFront || isCardHovered
                      ? "bg-[#E6F7F9] text-[#0089A7] border border-[#7DD3E1]/50"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {getTranslatedFeedback(feedback, "name").charAt(0)}
                </div>
                <div className="min-w-0">
                  <h5 className="font-bold text-xs sm:text-[13px] text-gray-900 truncate group-hover:text-[#0089A7] transition-colors">
                    {getTranslatedFeedback(feedback, "name")}
                  </h5>
                  <p className="text-[10px] text-gray-500 truncate max-w-[200px]">
                    {getTranslatedFeedback(feedback, "role")}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Dots indicating Active Testimonial */}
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
                  : "w-1.5 bg-[#D1E5E9] hover:bg-[#A3D0D8]"
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
