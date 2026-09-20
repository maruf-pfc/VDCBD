"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiLinkedinBoxFill,
  RiMailLine,
  RiUser3Line,
} from "react-icons/ri";

export interface Partner {
  name: string;
  role: string;
  specialty: string;
  image?: string;
  linkedin?: string;
  email?: string;
}

interface PartnerSliderProps {
  partners: Partner[];
}

export function PartnerSlider({ partners }: PartnerSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoplay, setIsAutoplay] = useState(true);
  const [itemsPerPage, setItemsPerPage] = useState(1);
  const [containerWidth, setContainerWidth] = useState(0);
  const sliderRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Update items per page & container width based on responsive breakpoints
  const updateDimensions = useCallback(() => {
    if (!sliderRef.current) return;
    const width = sliderRef.current.clientWidth;
    setContainerWidth(width);
    if (width < 640) {
      setItemsPerPage(1);
    } else if (width < 768) {
      setItemsPerPage(2);
    } else if (width < 1024) {
      setItemsPerPage(3);
    } else {
      setItemsPerPage(4);
    }
  }, []);

  useEffect(() => {
    updateDimensions();
    const el = sliderRef.current;
    if (!el) return;

    const resizeObserver = new ResizeObserver(() => {
      updateDimensions();
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
    };
  }, [updateDimensions]);

  const maxIndex = Math.max(0, partners.length - itemsPerPage);

  // Keep currentIndex within valid bounds if itemsPerPage changes
  useEffect(() => {
    setCurrentIndex((prev) => Math.min(prev, Math.max(0, partners.length - itemsPerPage)));
  }, [itemsPerPage, partners.length]);

  const resetAutoplay = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (!isAutoplay) return;
    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 4000);
  }, [isAutoplay, maxIndex]);

  useEffect(() => {
    resetAutoplay();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [resetAutoplay]);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    resetAutoplay();
  }, [maxIndex, resetAutoplay]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
    resetAutoplay();
  }, [maxIndex, resetAutoplay]);

  // Touch Swipe handlers for mobile devices
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
    touchEndX.current = e.targetTouches[0].clientX;
    setIsAutoplay(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 50) {
      nextSlide();
    } else if (diff < -50) {
      prevSlide();
    }
    setIsAutoplay(true);
  };

  const gap = 24; // gap-6 in pixels
  const cardWidth =
    containerWidth > 0
      ? (containerWidth - (itemsPerPage - 1) * gap) / itemsPerPage
      : undefined;
  const stepWidth = cardWidth !== undefined ? cardWidth + gap : 0;
  const translateX = cardWidth !== undefined ? -(currentIndex * stepWidth) : 0;

  return (
    <div
      className="relative w-full space-y-6"
      onMouseEnter={() => setIsAutoplay(false)}
      onMouseLeave={() => setIsAutoplay(true)}
      role="region"
      aria-label="Our Key Partners Slider"
    >
      {/* Slider Controls Header */}
      <div className="flex items-center justify-end pb-2 border-b border-border/40">
        <div className="flex items-center gap-2">
          {/* Previous Button */}
          <button
            onClick={prevSlide}
            className="p-2 rounded-full border border-border bg-card hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all shadow-xs cursor-pointer active:scale-95"
            aria-label="Previous Partner Slide"
          >
            <RiArrowLeftSLine className="text-lg" />
          </button>

          {/* Next Button */}
          <button
            onClick={nextSlide}
            className="p-2 rounded-full border border-border bg-card hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all shadow-xs cursor-pointer active:scale-95"
            aria-label="Next Partner Slide"
          >
            <RiArrowRightSLine className="text-lg" />
          </button>
        </div>
      </div>

      {/* Slider Track Wrapper */}
      <div
        ref={sliderRef}
        className="overflow-hidden touch-pan-y"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-400 ease-[cubic-bezier(0.25,1,0.5,1)] will-change-transform"
          style={{
            gap: `${gap}px`,
            transform:
              cardWidth !== undefined ? `translateX(${translateX}px)` : undefined,
          }}
        >
          {partners.map((member, i) => (
            <article
              key={i}
              className="group shrink-0 rounded-2xl border border-border bg-card overflow-hidden hover:border-primary/40 hover:shadow-lg transition-[border-color,box-shadow] duration-250 ease-out blueprint-corners"
              style={{
                width: cardWidth !== undefined ? `${cardWidth}px` : "100%",
              }}
            >
              <div className="blueprint-corners-inner" />

              {/* Partner Image Container */}
              <div className="relative aspect-[4/5] bg-muted overflow-hidden">
                {member.image ? (
                  <img
                    src={member.image}
                    alt={`${member.name} - ${member.role}`}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-400 ease-out group-hover:scale-105 will-change-transform motion-reduce:transform-none"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-primary/5 text-primary/30">
                    <RiUser3Line className="text-5xl" />
                  </div>
                )}

                {/* Social Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 ease-out flex items-end justify-center p-4 gap-3">
                  {member.linkedin && (
                    <a
                      href={member.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-9 h-9 rounded-full bg-white text-primary flex items-center justify-center transition-all hover:scale-110 shadow-md hover:bg-primary hover:text-white"
                      title={`${member.name} LinkedIn Profile`}
                    >
                      <RiLinkedinBoxFill className="text-lg" />
                    </a>
                  )}
                  {member.email && (
                    <a
                      href={`mailto:${member.email}`}
                      className="w-9 h-9 rounded-full bg-white text-primary flex items-center justify-center transition-all hover:scale-110 shadow-md hover:bg-primary hover:text-white"
                      title={`Email ${member.name}`}
                    >
                      <RiMailLine className="text-lg" />
                    </a>
                  )}
                </div>
              </div>

              {/* Info Panel */}
              <div className="p-5 space-y-1.5 text-center">
                <h3 className="font-heading font-bold text-sm text-heading truncate group-hover:text-primary transition-colors">
                  {member.name}
                </h3>
                <p className="text-[10px] font-mono font-bold text-primary uppercase tracking-wide">
                  {member.role}
                </p>
                <p className="text-[11px] text-muted-foreground font-medium font-sans line-clamp-2">
                  {member.specialty}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Pagination Dots */}
      <div className="flex items-center justify-center gap-2 pt-2">
        {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
          <button
            key={idx}
            onClick={() => {
              setCurrentIndex(idx);
              resetAutoplay();
            }}
            className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
              currentIndex === idx
                ? "w-8 bg-primary"
                : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/60"
            }`}
            aria-label={`Go to slide ${idx + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
