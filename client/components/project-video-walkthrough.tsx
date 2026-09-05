"use client";

import { RiVideoLine, RiFilmLine, RiPlayCircleLine } from "react-icons/ri";

interface ProjectVideoWalkthroughProps {
  videoUrl?: string | null;
  projectTitle: string;
  language?: "en" | "bn";
}

/**
 * Robust parser for YouTube URLs (watch, embed, shorts, youtu.be, live, mobile)
 */
export function getYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  const clean = url.trim();
  // Handles:
  // - https://www.youtube.com/watch?v=ID
  // - https://youtube.com/watch?v=ID&t=10s
  // - https://youtu.be/ID
  // - https://www.youtube.com/embed/ID
  // - https://www.youtube.com/shorts/ID
  // - https://www.youtube.com/live/ID
  // - https://m.youtube.com/watch?v=ID
  const match = clean.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/
  );
  if (match && match[1]) {
    return `https://www.youtube.com/embed/${match[1]}?rel=0&modestbranding=1&controls=1`;
  }
  return null;
}

/**
 * Robust parser for Vimeo URLs (direct ID, player, channels, showcase, groups)
 */
export function getVimeoEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  const clean = url.trim();
  // Handles:
  // - https://vimeo.com/123456789
  // - https://player.vimeo.com/video/123456789
  // - https://vimeo.com/channels/staffpicks/123456789
  // - https://vimeo.com/groups/name/videos/123456789
  const match = clean.match(
    /(?:vimeo\.com\/(?:video\/|channels\/(?:\w+\/)?|groups\/[^\/]*\/videos\/|album\/(?:\d+\/)?video\/)?|player\.vimeo\.com\/video\/)(\d+)/
  );
  if (match && match[1]) {
    return `https://player.vimeo.com/video/${match[1]}?title=0&byline=0&portrait=0&badge=0`;
  }
  return null;
}

export default function ProjectVideoWalkthrough({
  videoUrl,
  projectTitle,
  language = "en",
}: ProjectVideoWalkthroughProps) {
  if (!videoUrl || !videoUrl.trim()) return null;

  const ytEmbed = getYouTubeEmbedUrl(videoUrl);
  const vimeoEmbed = getVimeoEmbedUrl(videoUrl);

  return (
    <section aria-label="Project Video Walkthrough" className="space-y-4">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-border/60 pb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold text-primary uppercase tracking-wider">
            <RiFilmLine className="text-xs" />
            {language === "en" ? "Cinematic Walkthrough" : "সিনেমাটিক ভিডিও ওয়াকথ্রু"}
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-heading tracking-tight font-heading mt-0.5 flex items-center gap-2">
            <RiVideoLine className="text-primary text-xl" />
            {language === "en" ? "Project Video Tour" : "প্রজেক্ট ভিডিও ট্যুর"}
          </h2>
        </div>
        <span className="text-[11px] font-mono text-muted-foreground uppercase">
          Full HD 1080p Stream
        </span>
      </div>

      {/* Cinematic Video Player Frame */}
      <div className="relative rounded-2xl overflow-hidden bg-black border border-border/80 shadow-lg aspect-video w-full group">
        {ytEmbed ? (
          <iframe
            src={ytEmbed}
            title={`${projectTitle} - Video Walkthrough`}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : vimeoEmbed ? (
          <iframe
            src={vimeoEmbed}
            title={`${projectTitle} - Video Walkthrough`}
            className="w-full h-full border-0"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
        ) : (
          /* Direct Video URL (Cloudinary, mp4, webm) with clean native controls and no watermark */
          <video
            src={videoUrl}
            controls
            playsInline
            preload="metadata"
            className="w-full h-full object-contain"
          >
            Your browser does not support the video tag.
          </video>
        )}
      </div>
    </section>
  );
}
