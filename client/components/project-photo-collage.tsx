"use client";

import { useState } from "react";
import { RiZoomInLine, RiCloseLine, RiArrowLeftSLine, RiArrowRightSLine, RiImageLine } from "react-icons/ri";

export interface GalleryItem {
  id: string | number;
  url: string;
  title: string;
  aspect?: "tall" | "wide" | "square";
}

// Static default curated images that match the 4-column moodboard layout in the reference image
export const defaultMoodboardColumns: GalleryItem[][] = [
  // Column 1
  [
    {
      id: "c1-1",
      title: "Dining Suite with Art & Jute Rug",
      url: "https://images.unsplash.com/photo-1617806118233-18e1de247200?w=1000&auto=format&fit=crop&q=80",
      aspect: "tall",
    },
    {
      id: "c1-2",
      title: "Cozy Armchair Reading Corner",
      url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1000&auto=format&fit=crop&q=80",
      aspect: "tall",
    },
    {
      id: "c1-3",
      title: "Architectural Ceiling & Track Lighting",
      url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1000&auto=format&fit=crop&q=80",
      aspect: "square",
    },
  ],
  // Column 2
  [
    {
      id: "c2-1",
      title: "Spacious Island Kitchen with Pendant Fixtures",
      url: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=1000&auto=format&fit=crop&q=80",
      aspect: "tall",
    },
    {
      id: "c2-2",
      title: "Sunlit Archway Living Hall & Credenza",
      url: "https://images.unsplash.com/photo-1600210492493-0946911123ea?w=1000&auto=format&fit=crop&q=80",
      aspect: "tall",
    },
  ],
  // Column 3
  [
    {
      id: "c3-1",
      title: "Classic Armchairs Lounge Area",
      url: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1000&auto=format&fit=crop&q=80",
      aspect: "tall",
    },
    {
      id: "c3-2",
      title: "Open Island Dining & Barstools",
      url: "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?w=1000&auto=format&fit=crop&q=80",
      aspect: "wide",
    },
    {
      id: "c3-3",
      title: "Minimalist Feature Wall & Vintage Roman Clock",
      url: "https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?w=1000&auto=format&fit=crop&q=80",
      aspect: "square",
    },
  ],
  // Column 4
  [
    {
      id: "c4-1",
      title: "Arched Mirror Reflection of Luxury Living Room",
      url: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1000&auto=format&fit=crop&q=80",
      aspect: "tall",
    },
    {
      id: "c4-2",
      title: "Shiplap Fireplace with Rustic Timber Mantel",
      url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1000&auto=format&fit=crop&q=80",
      aspect: "tall",
    },
  ],
];

interface ProjectPhotoCollageProps {
  customImages?: string[];
  projectTitle: string;
}

export default function ProjectPhotoCollage({ customImages, projectTitle }: ProjectPhotoCollageProps) {
  const [activeLightboxIndex, setActiveLightboxIndex] = useState<number | null>(null);

  // Flatten all items for modal lightbox navigation
  const allImages = defaultMoodboardColumns.flat();

  const handleOpenLightbox = (index: number) => {
    setActiveLightboxIndex(index);
  };

  const handleCloseLightbox = () => {
    setActiveLightboxIndex(null);
  };

  const handleNext = () => {
    if (activeLightboxIndex !== null) {
      setActiveLightboxIndex((activeLightboxIndex + 1) % allImages.length);
    }
  };

  const handlePrev = () => {
    if (activeLightboxIndex !== null) {
      setActiveLightboxIndex((activeLightboxIndex - 1 + allImages.length) % allImages.length);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-primary uppercase tracking-wider">
            <RiImageLine className="text-xs" /> Visual Moodboard & Gallery
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-heading tracking-tight font-heading mt-1">
            Design & Execution Showcase
          </h2>
        </div>
        <p className="text-xs text-muted-foreground font-mono">
          Click any frame to inspect high-resolution details
        </p>
      </div>

      {/* 4-Column Mosaic Grid matching the uploaded reference image */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {defaultMoodboardColumns.map((col, colIdx) => (
          <div key={colIdx} className="flex flex-col gap-4 sm:gap-5">
            {col.map((item) => {
              const globalIndex = allImages.findIndex((img) => img.id === item.id);
              
              // Determine dynamic height based on aspect ratio
              let heightClass = "h-[280px] sm:h-[320px]";
              if (item.aspect === "tall") {
                heightClass = "h-[340px] sm:h-[400px]";
              } else if (item.aspect === "wide") {
                heightClass = "h-[200px] sm:h-[230px]";
              } else if (item.aspect === "square") {
                heightClass = "h-[220px] sm:h-[260px]";
              }

              return (
                <div
                  key={item.id}
                  onClick={() => handleOpenLightbox(globalIndex)}
                  className={`group relative ${heightClass} w-full rounded-2xl overflow-hidden border border-border/80 bg-muted shadow-sm hover:shadow-xl hover:border-primary/50 transition-all duration-300 cursor-pointer`}
                >
                  <img
                    src={item.url}
                    alt={`${projectTitle} - ${item.title}`}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  {/* Subtle overlay gradient on hover */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4 text-white">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-heading font-bold drop-shadow-md line-clamp-1">
                        {item.title}
                      </p>
                      <div className="w-7 h-7 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
                        <RiZoomInLine className="text-white text-sm" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Lightbox Modal */}
      {activeLightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-200"
          onClick={handleCloseLightbox}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={handleCloseLightbox}
            className="absolute top-5 right-5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-2.5 rounded-full transition-all cursor-pointer z-20"
            aria-label="Close Lightbox"
          >
            <RiCloseLine className="text-2xl" />
          </button>

          {/* Prev button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-3 rounded-full transition-all cursor-pointer z-20"
            aria-label="Previous image"
          >
            <RiArrowLeftSLine className="text-3xl" />
          </button>

          {/* Next button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-3 rounded-full transition-all cursor-pointer z-20"
            aria-label="Next image"
          >
            <RiArrowRightSLine className="text-3xl" />
          </button>

          {/* Active Image container */}
          <div
            className="max-w-5xl max-h-[85vh] flex flex-col items-center justify-center space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={allImages[activeLightboxIndex].url}
              alt={allImages[activeLightboxIndex].title}
              className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-2xl border border-white/10"
            />
            <div className="text-center space-y-1">
              <p className="text-sm font-semibold text-white">
                {allImages[activeLightboxIndex].title}
              </p>
              <p className="text-[11px] text-zinc-400 font-mono">
                Frame {activeLightboxIndex + 1} of {allImages.length} &bull; {projectTitle}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
