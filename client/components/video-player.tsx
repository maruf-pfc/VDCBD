"use client";

import { useEffect, useRef, useState } from "react";
import {
  RiPlayFill,
  RiPauseFill,
  RiVolumeUpFill,
  RiVolumeMuteFill,
  RiFullscreenFill,
  RiFullscreenExitFill,
  RiShieldUserLine,
  RiLoader4Line,
} from "react-icons/ri";
import { useAuthStore } from "@/stores/auth.store";

interface VideoPlayerProps {
  videoUrl?: string | null;
  title?: string;
}

export function VideoPlayer({ videoUrl, title }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const authUser = useAuthStore((s) => s.user);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isWindowBlurred, setIsWindowBlurred] = useState(false);
  const [watermarkPosIndex, setWatermarkPosIndex] = useState(0);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Focus loss & Screen Recording protection (pause & obscure frame when window loses focus)
  useEffect(() => {
    const handleBlur = () => {
      setIsWindowBlurred(true);
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
    };
    const handleFocus = () => {
      setIsWindowBlurred(false);
    };

    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  // Watermark position shifting every 6 seconds to deter screen recording tools
  useEffect(() => {
    const watermarkInterval = setInterval(() => {
      setWatermarkPosIndex((prev) => (prev + 1) % 4);
    }, 6000);
    return () => clearInterval(watermarkInterval);
  }, []);

  // Controls visibility timer
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
      }
    }, 2500);
  };

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [isPlaying]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      void videoRef.current.play().catch(() => setIsPlaying(false));
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(Number.isFinite(videoRef.current.duration) ? videoRef.current.duration : 0);
      setIsLoading(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (videoRef.current) {
      const time = parseFloat(e.target.value);
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (videoRef.current) {
      const vol = parseFloat(e.target.value);
      videoRef.current.volume = vol;
      setVolume(vol);
      setIsMuted(vol === 0);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      const nextMuted = !isMuted;
      videoRef.current.muted = nextMuted;
      setIsMuted(nextMuted);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current || !document.fullscreenEnabled) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => {
        console.error("Error attempting to enable full-screen:", err);
      });

    } else {
      void document.exitFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds)) return "00:00";
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  if (!videoUrl) {
    return <div className="aspect-video w-full rounded-2xl bg-zinc-950 flex items-center justify-center text-zinc-300 text-sm">Video not available.</div>;
  }

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={title || "Lesson video"}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.code === "Space") { e.preventDefault(); togglePlay(); }
        else if (e.code === "KeyM") { e.preventDefault(); toggleMute(); }
        else if (e.code === "KeyF") { e.preventDefault(); toggleFullscreen(); }
      }}
      onFocus={() => setShowControls(true)}
      onTouchStart={() => setShowControls(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-zinc-800 shadow-2xl group select-none"
    >
      {/* 3. Transparent Security Overlay & Double click to Fullscreen */}
      <div
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className="absolute inset-0 z-10 cursor-pointer"
      />

      {/* Dynamic Shifting Telemetry Watermark */}
      <div
        className={`absolute z-10 pointer-events-none opacity-30 select-none flex items-center gap-1.5 bg-black/70 px-2.5 py-1 rounded border border-white/10 text-[9px] font-mono font-bold text-white tracking-widest uppercase transition-all duration-700 ${
          watermarkPosIndex === 0
            ? "top-4 left-4"
            : watermarkPosIndex === 1
            ? "top-4 right-4"
            : watermarkPosIndex === 2
            ? "bottom-16 right-4"
            : "top-1/2 left-6 -translate-y-1/2"
        }`}
      >
        <RiShieldUserLine className="text-cyan-400 text-xs shrink-0" />
        <span>{authUser?.email || authUser?.fullName || "VDCBD ACADEMY"}</span>
      </div>

      {/* Focus Loss / Anti-Screen Recording Privacy Shield */}
      {isWindowBlurred && isPlaying && (
        <div className="absolute inset-0 z-20 bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center text-zinc-300 space-y-2">
          <RiShieldUserLine className="text-4xl text-cyan-400 animate-pulse" />
          <h5 className="font-bold text-sm text-white">PLAYBACK PAUSED</h5>
          <p className="text-[11px] text-zinc-400 max-w-xs font-sans">
            Playback paused automatically while window focus is inactive to protect proprietary class materials.
          </p>
        </div>
      )}

      {/* Cloudinary Stream / HTML5 Secure Tag */}
      {videoUrl && (
        <video
          ref={videoRef}
          src={videoUrl}
          preload="metadata"
          playsInline
          onError={() => { setHasError(true); setIsLoading(false); }}
          onCanPlay={() => setIsLoading(false)}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onWaiting={() => setIsLoading(true)}
          onPlaying={() => setIsLoading(false)}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          disablePictureInPicture
          controlsList="nodownload nofullscreen noremoteplayback"
          className="w-full h-full object-contain pointer-events-none"
        />
      )}

      {/* 4. Loader Overlay */}
      {hasError && <div role="alert" className="absolute inset-0 bg-black/90 flex items-center justify-center z-30 text-white text-sm p-4 text-center">Video could not be loaded. Please reload and try again.</div>}
      {isLoading && !hasError && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-20">
          <RiLoader4Line className="text-4xl text-cyan-400 animate-spin" />
        </div>
      )}

      {/* 5. Custom Premium Controls Overlay */}
      <div
        className={`absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-4 flex flex-col gap-3 z-20 transition-all duration-300 ${
          showControls ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3 pointer-events-none"
        }`}
      >
        {/* Progress Bar */}
        <div className="flex items-center gap-3 w-full">
          <span className="text-[10px] text-zinc-400 font-medium select-none">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            aria-label="Seek video"
            min="0"
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="flex-1 h-1.5 rounded-full bg-zinc-700 appearance-none cursor-pointer accent-secondary hover:h-2 transition-all"
            style={{
              background: `linear-gradient(to right, var(--secondary) 0%, var(--secondary) ${(currentTime / (duration || 1)) * 100}%, #3f3f46 ${(currentTime / (duration || 1)) * 100}%, #3f3f46 100%)`
            }}
          />
          <span className="text-[10px] text-zinc-400 font-medium select-none">
            {formatTime(duration)}
          </span>
        </div>

        {/* Buttons & Watermark */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Play/Pause */}
            <button
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="text-white hover:text-cyan-400 transition-colors p-1"
            >
              {isPlaying ? <RiPauseFill className="text-xl" /> : <RiPlayFill className="text-xl" />}
            </button>

            {/* Volume */}
            <div className="flex items-center gap-2 group/volume">
              <button
                onClick={toggleMute}
                aria-label={isMuted ? "Unmute" : "Mute"}
                className="text-white hover:text-cyan-400 transition-colors p-1"
              >
                {isMuted ? <RiVolumeMuteFill className="text-lg" /> : <RiVolumeUpFill className="text-lg" />}
              </button>
              <input
                type="range"
                aria-label="Volume"
                min="0"
                max="1"
                step="0.1"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-0 group-hover/volume:w-16 h-1 rounded-full bg-zinc-700 appearance-none cursor-pointer accent-cyan-400 transition-all duration-300"
              />
            </div>

            {/* Video Title */}
            {title && (
              <span className="hidden sm:inline text-xs font-semibold text-zinc-300 truncate max-w-xs">
                {title}
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            {/* Watermark Logo */}
            <span className="text-[10px] tracking-widest text-zinc-500 font-bold select-none hover:text-cyan-400 transition-colors">
              VDCBD ACADEMY
            </span>

            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className="text-white hover:text-cyan-400 transition-colors p-1"
            >
              {isFullscreen ? <RiFullscreenExitFill className="text-lg" /> : <RiFullscreenFill className="text-lg" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
