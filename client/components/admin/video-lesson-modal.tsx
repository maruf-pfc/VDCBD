"use client";

import { useState, useRef, useEffect, ChangeEvent } from "react";
import Image from "next/image";
import { toast } from "sonner";
import {
  RiUploadCloud2Line,
  RiSearchLine,
  RiFilmLine,
  RiCheckLine,
  RiLoader4Line,
  RiCloseLine,
  RiTimeLine,
  RiFolderVideoLine,
} from "react-icons/ri";
import { uploadService, type FileUploadResponseDto } from "@/services/upload.service";

interface VideoLessonModalProps {
  lesson: {
    id?: string;
    moduleId: string;
    title: string;
    videoUrl?: string;
    order: number;
    durationInSeconds: number;
    isPublished: boolean;
  };
  onClose: () => void;
  onSave: (lesson: {
    id?: string;
    moduleId: string;
    title: string;
    videoUrl?: string;
    order: number;
    durationInSeconds: number;
    isPublished: boolean;
  }) => void;
  isSaving: boolean;
}

export default function VideoLessonModal({
  lesson: initialLesson,
  onClose,
  onSave,
  isSaving,
}: VideoLessonModalProps) {
  const [lesson, setLesson] = useState(initialLesson);
  const [showLibrarySearch, setShowLibrarySearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<FileUploadResponseDto[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Single video upload state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cleanFileName = (filename: string): string => {
    return filename
      .replace(/\.[^/.]+$/, "")
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim();
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    setIsSearching(true);
    try {
      const res = await uploadService.searchAssets(query, "video", "videos");
      setSearchResults(res.data || []);
    } catch {
      // ignore
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (showLibrarySearch) {
      handleSearch(searchQuery);
    }
  }, [showLibrarySearch]);

  const handleSelectAsset = (asset: FileUploadResponseDto) => {
    const suggestedTitle = lesson.title.trim() === "" ? cleanFileName(asset.originalFileName || asset.publicId) : lesson.title;
    const duration = asset.duration ? Math.round(asset.duration) : lesson.durationInSeconds;

    setLesson({
      ...lesson,
      videoUrl: asset.url,
      title: suggestedTitle,
      durationInSeconds: duration > 0 ? duration : 600,
    });
    setShowLibrarySearch(false);
    toast.success("Assigned video from Cloudinary library!");
  };

  const handleVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      toast.error("Please select a valid video file (MP4, WebM, MOV).");
      return;
    }

    setIsUploading(true);
    setUploadPercent(10);
    toast.info("Uploading video and transcoding stream on Cloudinary...");

    const fakeInterval = setInterval(() => {
      setUploadPercent((prev) => (prev && prev < 85 ? prev + 15 : prev));
    }, 1200);

    try {
      const res = await uploadService.uploadVideo(file, "videos");
      clearInterval(fakeInterval);
      setUploadPercent(100);

      if (res.data) {
        const asset = res.data;
        const suggestedTitle = lesson.title.trim() === "" ? cleanFileName(asset.originalFileName || file.name) : lesson.title;
        const duration = asset.duration ? Math.round(asset.duration) : lesson.durationInSeconds;

        setLesson({
          ...lesson,
          videoUrl: asset.url,
          title: suggestedTitle,
          durationInSeconds: duration > 0 ? duration : 600,
        });

        toast.success(`Video "${file.name}" uploaded and optimized!`);
      }
    } catch (err: unknown) {
      clearInterval(fakeInterval);
      const msg = err instanceof Error ? err.message : "Video upload failed";
      toast.error(msg);
    } finally {
      setIsUploading(false);
      setUploadPercent(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const formatDurationDisplay = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s > 0 ? `${s}s` : ""}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="rounded-xl border border-border bg-background p-5 space-y-4 shadow-2xl w-full max-w-lg animate-in fade-in zoom-in-95 duration-150 text-foreground max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-2 border-b border-border">
          <h4 className="font-bold text-sm text-heading flex items-center gap-2">
            <RiFilmLine className="text-primary text-base" />
            {lesson.id ? "Edit Video Class Details" : "Add Video Class"}
          </h4>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-muted rounded-md text-foreground transition-colors"
          >
            <RiCloseLine className="text-lg" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Class Title */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-muted-foreground">Class Title *</label>
            <input
              type="text"
              value={lesson.title}
              placeholder="e.g. Introduction to Modern React Architecture"
              onChange={(e) => setLesson({ ...lesson, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
            />
          </div>

          {/* Video Stream URL & Uploader / Library Search */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-muted-foreground">Video Stream Source</label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowLibrarySearch(!showLibrarySearch)}
                  className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
                >
                  <RiFolderVideoLine />
                  {showLibrarySearch ? "Hide Library" : "Search Library"}
                </button>
                <span className="text-muted-foreground text-xs">•</span>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1 disabled:opacity-50"
                >
                  <RiUploadCloud2Line />
                  {isUploading ? "Uploading..." : "Upload Video"}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={handleVideoUpload}
                  className="hidden"
                />
              </div>
            </div>

            {/* Video URL Input */}
            <input
              type="text"
              value={lesson.videoUrl || ""}
              placeholder="https://res.cloudinary.com/... or paste video URL"
              onChange={(e) => setLesson({ ...lesson, videoUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-1 focus:ring-primary text-foreground font-mono"
            />

            {/* Upload Progress Bar */}
            {isUploading && (
              <div className="p-3 rounded-lg border border-primary/20 bg-primary/5 space-y-1.5 animate-in fade-in">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-heading flex items-center gap-1.5">
                    <RiLoader4Line className="animate-spin text-primary" />
                    Transcoding & chunking video...
                  </span>
                  <span className="font-mono text-primary font-bold">{uploadPercent}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-primary h-full transition-all duration-300"
                    style={{ width: `${uploadPercent}%` }}
                  />
                </div>
              </div>
            )}

            {/* Cloudinary Library Search Dropdown */}
            {showLibrarySearch && (
              <div className="p-3 rounded-lg border border-border bg-card space-y-3 animate-in fade-in">
                <div className="relative">
                  <RiSearchLine className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="Search uploaded videos by filename or title..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                  />
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1.5 divide-y divide-border/40">
                  {isSearching ? (
                    <div className="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-1.5">
                      <RiLoader4Line className="animate-spin text-primary" />
                      Searching Cloudinary library...
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="py-4 text-center text-xs text-muted-foreground">
                      No videos found in library. Upload one above or to the Media Library.
                    </div>
                  ) : (
                    searchResults.map((asset) => (
                      <div
                        key={asset.publicId}
                        onClick={() => handleSelectAsset(asset)}
                        className="pt-1.5 flex items-center justify-between p-2 rounded-md hover:bg-muted/50 cursor-pointer transition-colors group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative w-12 h-8 rounded bg-muted overflow-hidden shrink-0">
                            {asset.thumbnailUrl ? (
                              <Image
                                src={asset.thumbnailUrl}
                                alt={asset.originalFileName || asset.publicId}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                <RiFilmLine />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-xs text-heading truncate block group-hover:text-primary transition-colors">
                              {asset.originalFileName || asset.publicId.split("/").pop()}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {asset.duration ? `${Math.round(asset.duration)}s` : "Video"} • {asset.format?.toUpperCase()}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="px-2 py-1 text-[11px] font-semibold bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground rounded transition-colors shrink-0"
                        >
                          Assign
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Order and Duration */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground">Class Order</label>
              <input
                type="number"
                min="1"
                value={lesson.order}
                onChange={(e) => setLesson({ ...lesson, order: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground flex items-center justify-between">
                <span>Duration (Seconds)</span>
                <span className="text-[10px] text-primary font-normal font-mono">
                  {formatDurationDisplay(lesson.durationInSeconds)}
                </span>
              </label>
              <input
                type="number"
                min="0"
                step="10"
                value={lesson.durationInSeconds}
                onChange={(e) => setLesson({ ...lesson, durationInSeconds: parseInt(e.target.value) || 600 })}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
              />
            </div>
          </div>

          {/* Publish Checkbox */}
          <div className="flex items-center gap-2 pt-1">
            <input
              id="lessonPublishToggle"
              type="checkbox"
              checked={lesson.isPublished}
              onChange={(e) => setLesson({ ...lesson, isPublished: e.target.checked })}
              className="w-4 h-4 text-primary border-border rounded focus:ring-primary"
            />
            <label htmlFor="lessonPublishToggle" className="text-xs font-semibold text-muted-foreground cursor-pointer select-none">
              Publish Video Class Immediately (visible to enrolled students)
            </label>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 justify-end pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSaving || !lesson.title.trim()}
            onClick={() => onSave(lesson)}
            className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg transition-colors shadow-sm disabled:opacity-50"
          >
            {isSaving ? "Saving..." : lesson.id ? "Update Class" : "Add Class"}
          </button>
        </div>
      </div>
    </div>
  );
}
