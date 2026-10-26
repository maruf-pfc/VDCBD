"use client";

import { useState, useEffect, useRef, ChangeEvent, DragEvent } from "react";
import Image from "next/image";
import { toast } from "sonner";
import {
  RiUploadCloud2Line,
  RiVideoLine,
  RiImageLine,
  RiSearchLine,
  RiDeleteBinLine,
  RiFileCopyLine,
  RiCheckLine,
  RiPlayCircleLine,
  RiCloseLine,
  RiLoader4Line,
  RiRefreshLine,
  RiFilmLine,
  RiInformationLine,
} from "react-icons/ri";
import { uploadService, type FileUploadResponseDto, type BulkUploadResponseDto } from "@/services/upload.service";

export default function AdminMediaLibraryPage() {
  const [activeTab, setActiveTab] = useState<"video" | "image">("video");
  const [searchQuery, setSearchQuery] = useState("");
  const [assets, setAssets] = useState<FileUploadResponseDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewVideo, setPreviewVideo] = useState<{ url: string; title: string } | null>(null);

  // Upload state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<BulkUploadResponseDto | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchAssets = async (query = searchQuery, type = activeTab) => {
    setLoading(true);
    try {
      const folder = type === "video" ? "videos" : "general";
      const res = await uploadService.searchAssets(query, type, folder);
      setAssets(res.data || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load assets from Cloudinary";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets(searchQuery, activeTab);
  }, [activeTab]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAssets(searchQuery, activeTab);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Stream URL copied to clipboard!");
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleDelete = async (publicId: string, isVideo: boolean) => {
    if (!confirm(`Are you sure you want to delete this ${isVideo ? "video" : "image"}?`)) return;
    try {
      await uploadService.deleteFile(publicId, isVideo);
      toast.success("Asset deleted successfully.");
      setAssets((prev) => prev.filter((a) => a.publicId !== publicId));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Delete failed";
      toast.error(msg);
    }
  };

  const handleFilesSelected = async (files: FileList | File[]) => {
    const fileList = Array.from(files);
    if (fileList.length === 0) return;

    const folder = activeTab === "video" ? "videos" : "general";
    setIsUploading(true);
    setUploadProgress(null);

    try {
      if (fileList.length === 1 && activeTab === "video") {
        toast.info("Uploading and optimizing video stream in background...");
        const res = await uploadService.uploadVideo(fileList[0], folder);
        if (res.data) {
          const newAsset = res.data;
          toast.success(`Video "${fileList[0].name}" uploaded and optimized!`);
          setAssets((prev) => [newAsset, ...prev]);
        }
      } else {
        toast.info(`Queued ${fileList.length} files for bulk background processing...`);
        const finalJob = await uploadService.uploadBulk(fileList, folder, (progress) => {
          setUploadProgress(progress);
        });

        if (finalJob.results && finalJob.results.length > 0) {
          toast.success(`Bulk upload completed! ${finalJob.results.length} files processed.`);
          setAssets((prev) => [...finalJob.results, ...prev]);
        }
        if (finalJob.errors && finalJob.errors.length > 0) {
          toast.error(`${finalJob.errors.length} file(s) failed during processing.`);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      toast.error(msg);
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadProgress(null), 4000);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const formatBytes = (bytes?: number) => {
    if (!bytes) return "Unknown size";
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return null;
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold font-heading text-heading">
            Media & Video Library
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Optimized Cloudinary master storage for course videos, lesson streaming, and gallery assets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchAssets()}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-muted transition-colors text-foreground"
          >
            <RiRefreshLine className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
          >
            <RiUploadCloud2Line className="text-sm" />
            {isUploading ? "Uploading..." : `Upload ${activeTab === "video" ? "Videos" : "Images"}`}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={activeTab === "video" ? "video/mp4,video/webm,video/quicktime" : "image/*"}
            onChange={(e: ChangeEvent<HTMLInputElement>) => e.target.files && handleFilesSelected(e.target.files)}
            className="hidden"
          />
        </div>
      </div>

      {/* Upload Dropzone & Live SSE Progress Bar */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative rounded-xl border-2 border-dashed p-6 text-center transition-all ${
          isDragging
            ? "border-primary bg-primary/5 scale-[0.99]"
            : "border-border hover:border-border/80 bg-card/60"
        }`}
      >
        <div className="max-w-md mx-auto space-y-2">
          <div className="w-12 h-12 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center text-2xl">
            {isUploading ? <RiLoader4Line className="animate-spin" /> : <RiUploadCloud2Line />}
          </div>
          <h3 className="font-semibold text-sm text-heading">
            Drag & drop {activeTab === "video" ? "videos" : "images"} here or click to browse
          </h3>
          <p className="text-xs text-muted-foreground">
            {activeTab === "video"
              ? "Chunked streaming upload with automatic H.264 transcoding and poster frame generation. Up to 500MB per video."
              : "Bulk image uploads with automatic WebP transformation and responsive retina thumbnails."}
          </p>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline pt-1"
          >
            Select from device
          </button>
        </div>

        {/* Live SSE Progress Streaming Display */}
        {uploadProgress && (
          <div className="mt-4 p-4 rounded-lg border border-primary/20 bg-primary/5 text-left space-y-2 animate-in fade-in">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-heading flex items-center gap-1.5">
                <RiLoader4Line className="animate-spin text-primary" />
                Background Worker: {uploadProgress.status}
              </span>
              <span className="font-mono text-primary font-bold">
                {uploadProgress.progressPercentage}%
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
              <div
                className="bg-primary h-full transition-all duration-300 ease-out"
                style={{ width: `${uploadProgress.progressPercentage}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>
                Processed {uploadProgress.processedFiles} of {uploadProgress.totalFiles} files
              </span>
              {uploadProgress.failedFiles > 0 && (
                <span className="text-destructive font-medium">
                  {uploadProgress.failedFiles} failed
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Tabs & Search Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-border pb-4">
        {/* Type Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-muted/30 border border-border w-full sm:w-auto">
          <button
            onClick={() => setActiveTab("video")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold transition-all flex-1 sm:flex-none justify-center ${
              activeTab === "video"
                ? "bg-background text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <RiFilmLine />
            Videos & Lessons
          </button>
          <button
            onClick={() => setActiveTab("image")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold transition-all flex-1 sm:flex-none justify-center ${
              activeTab === "image"
                ? "bg-background text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <RiImageLine />
            Images & Thumbnails
          </button>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${activeTab}s by filename or title...`}
            className="w-full pl-9 pr-16 py-1.5 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-0.5 text-[11px] font-semibold bg-muted hover:bg-muted/80 text-foreground rounded transition-colors"
          >
            Search
          </button>
        </form>
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-2">
          <RiLoader4Line className="animate-spin text-3xl text-primary mx-auto" />
          <p className="text-xs text-muted-foreground">Searching Cloudinary media repository...</p>
        </div>
      ) : assets.length === 0 ? (
        <div className="py-16 text-center space-y-2 border border-dashed border-border rounded-xl">
          <div className="w-10 h-10 rounded-full bg-muted mx-auto flex items-center justify-center text-muted-foreground text-xl">
            {activeTab === "video" ? <RiVideoLine /> : <RiImageLine />}
          </div>
          <h4 className="font-semibold text-sm text-heading">No {activeTab}s found</h4>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {searchQuery
              ? `No ${activeTab}s matching "${searchQuery}". Try a different search query.`
              : `Upload some ${activeTab}s above to start organizing course videos and project media.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {assets.map((asset) => {
            const isVideo = asset.resourceType === "video" || activeTab === "video";
            const durationBadge = formatDuration(asset.duration);

            return (
              <div
                key={asset.publicId}
                className="group relative rounded-xl border border-border bg-card overflow-hidden hover:shadow-md transition-all flex flex-col"
              >
                {/* Media Thumbnail Container */}
                <div className="relative aspect-video bg-muted/40 overflow-hidden">
                  {asset.thumbnailUrl || !isVideo ? (
                    <Image
                      src={asset.thumbnailUrl || asset.url}
                      alt={asset.originalFileName || asset.publicId}
                      fill
                      unoptimized
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      <RiFilmLine className="text-4xl opacity-50" />
                    </div>
                  )}

                  {/* Play Video Overlay for Videos */}
                  {isVideo && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewVideo({
                          url: asset.url,
                          title: asset.originalFileName || asset.publicId,
                        })
                      }
                      className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Preview Video"
                    >
                      <div className="w-11 h-11 rounded-full bg-primary/90 text-primary-foreground flex items-center justify-center text-2xl shadow-lg hover:scale-110 transition-transform">
                        <RiPlayCircleLine />
                      </div>
                    </button>
                  )}

                  {/* Badges */}
                  <div className="absolute top-2 left-2 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-black/70 text-white backdrop-blur-xs font-mono">
                      {asset.format || (isVideo ? "mp4" : "img")}
                    </span>
                    {durationBadge && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-primary/90 text-primary-foreground backdrop-blur-xs font-mono">
                        {durationBadge}
                      </span>
                    )}
                  </div>
                </div>

                {/* Info & Actions */}
                <div className="p-3 flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <h5
                      className="font-semibold text-xs text-heading truncate"
                      title={asset.originalFileName || asset.publicId}
                    >
                      {asset.originalFileName || asset.publicId.split("/").pop()}
                    </h5>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5 font-mono">
                      <span>{formatBytes(asset.bytes)}</span>
                      {asset.width && asset.height && (
                        <span>• {asset.width}x{asset.height}</span>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-between gap-1 pt-2 border-t border-border/60">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(asset.url, asset.publicId)}
                      className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {copiedId === asset.publicId ? (
                        <>
                          <RiCheckLine className="text-success text-xs" />
                          <span className="text-success">Copied!</span>
                        </>
                      ) : (
                        <>
                          <RiFileCopyLine className="text-xs" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(asset.publicId, isVideo)}
                      className="p-1 text-muted-foreground hover:text-destructive transition-colors text-xs"
                      title="Delete Asset"
                    >
                      <RiDeleteBinLine />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Video Preview Modal */}
      {previewVideo && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="relative w-full max-w-3xl bg-background rounded-xl overflow-hidden shadow-2xl border border-border">
            <div className="flex items-center justify-between p-3 border-b border-border">
              <h4 className="font-semibold text-xs text-heading truncate pr-4">
                {previewVideo.title}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewVideo(null)}
                className="p-1 hover:bg-muted rounded-md text-foreground transition-colors"
              >
                <RiCloseLine className="text-lg" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              <video
                src={previewVideo.url}
                controls
                autoPlay
                className="w-full h-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
