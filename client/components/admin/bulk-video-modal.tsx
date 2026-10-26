"use client";

import { useState, useRef, ChangeEvent, DragEvent } from "react";
import { toast } from "sonner";
import {
  RiUploadCloud2Line,
  RiFilmLine,
  RiLoader4Line,
  RiCloseLine,
  RiCheckLine,
  RiDeleteBinLine,
} from "react-icons/ri";
import { uploadService, type BulkUploadResponseDto } from "@/services/upload.service";

interface BulkVideoModalProps {
  moduleId: string;
  moduleTitle: string;
  existingCount: number;
  onClose: () => void;
  onLessonsCreated: (lessons: Array<{
    moduleId: string;
    title: string;
    videoUrl: string;
    order: number;
    durationInSeconds: number;
    isPublished: boolean;
  }>) => Promise<void>;
}

export default function BulkVideoModal({
  moduleId,
  moduleTitle,
  existingCount,
  onClose,
  onLessonsCreated,
}: BulkVideoModalProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<BulkUploadResponseDto | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cleanFileName = (filename: string): string => {
    return filename
      .replace(/\.[^/.]+$/, "")
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim();
  };

  const handleFiles = (files: FileList | File[]) => {
    const vids = Array.from(files).filter((f) => f.type.startsWith("video/"));
    if (vids.length === 0) {
      toast.error("Please select valid video files (MP4, WebM, MOV).");
      return;
    }
    setSelectedFiles((prev) => [...prev, ...vids]);
  };

  const removeFile = (idx: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const startBulkUpload = async () => {
    if (selectedFiles.length === 0) return;

    setIsUploading(true);
    toast.info(`Queued ${selectedFiles.length} videos for background upload and transcoding...`);

    try {
      const finalJob = await uploadService.uploadBulk(
        selectedFiles,
        "videos",
        (progress) => setUploadProgress(progress)
      );

      if (finalJob.results && finalJob.results.length > 0) {
        toast.info("Registering video classes in curriculum module...");

        // Map uploaded assets to lessons
        const newLessons = finalJob.results.map((res, i) => ({
          moduleId,
          title: cleanFileName(res.originalFileName || `Class ${existingCount + i + 1}`),
          videoUrl: res.url,
          order: existingCount + i + 1,
          durationInSeconds: res.duration ? Math.round(res.duration) : 600,
          isPublished: true,
        }));

        await onLessonsCreated(newLessons);
        toast.success(`Successfully uploaded and created ${newLessons.length} video classes!`);
        onClose();
      } else {
        throw new Error(finalJob.errors?.[0] || "No videos were successfully processed.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Bulk upload failed";
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="rounded-xl border border-border bg-background p-5 space-y-4 shadow-2xl w-full max-w-lg animate-in fade-in zoom-in-95 duration-150 text-foreground max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-2 border-b border-border">
          <div>
            <h4 className="font-bold text-sm text-heading flex items-center gap-2">
              <RiFilmLine className="text-primary text-base" />
              Bulk Upload Video Classes
            </h4>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Module: <span className="font-semibold text-foreground">{moduleTitle}</span>
            </p>
          </div>
          <button
            type="button"
            disabled={isUploading}
            onClick={onClose}
            className="p-1 hover:bg-muted rounded-md text-foreground transition-colors disabled:opacity-50"
          >
            <RiCloseLine className="text-lg" />
          </button>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e: DragEvent<HTMLDivElement>) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e: DragEvent<HTMLDivElement>) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
          }}
          className={`rounded-xl border-2 border-dashed p-5 text-center transition-all ${
            isDragging
              ? "border-primary bg-primary/5 scale-[0.99]"
              : "border-border hover:border-border/80 bg-card/60"
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center text-xl mb-2">
            <RiUploadCloud2Line />
          </div>
          <h5 className="font-semibold text-xs text-heading">
            Drop multiple video files here
          </h5>
          <p className="text-[11px] text-muted-foreground mt-1">
            Files will be uploaded concurrently in background and assigned in sequence.
          </p>
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="mt-2 px-3 py-1 text-xs font-semibold rounded-md bg-muted hover:bg-muted/80 text-foreground transition-colors disabled:opacity-50"
          >
            Browse Videos
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="video/mp4,video/webm,video/quicktime"
            onChange={(e: ChangeEvent<HTMLInputElement>) => e.target.files && handleFiles(e.target.files)}
            className="hidden"
          />
        </div>

        {/* Selected Files List */}
        {selectedFiles.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>{selectedFiles.length} videos selected</span>
              <button
                type="button"
                disabled={isUploading}
                onClick={() => setSelectedFiles([])}
                className="text-[11px] text-destructive hover:underline disabled:opacity-50"
              >
                Clear all
              </button>
            </div>

            <div className="max-h-40 overflow-y-auto space-y-1 divide-y divide-border/40 border border-border rounded-lg p-2 bg-card">
              {selectedFiles.map((f, idx) => (
                <div key={idx} className="pt-1 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    <span className="font-mono text-[10px] text-muted-foreground w-4 shrink-0">
                      {existingCount + idx + 1}.
                    </span>
                    <span className="truncate font-medium text-heading">
                      {cleanFileName(f.name)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {(f.size / (1024 * 1024)).toFixed(1)} MB
                    </span>
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => removeFile(idx)}
                      className="text-muted-foreground hover:text-destructive p-0.5"
                    >
                      <RiDeleteBinLine />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SSE Live Progress Bar */}
        {uploadProgress && (
          <div className="p-3.5 rounded-lg border border-primary/20 bg-primary/5 space-y-2 animate-in fade-in">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-heading flex items-center gap-1.5">
                <RiLoader4Line className="animate-spin text-primary" />
                Processing: {uploadProgress.status}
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
                Processed {uploadProgress.processedFiles} of {uploadProgress.totalFiles} videos
              </span>
              {uploadProgress.failedFiles > 0 && (
                <span className="text-destructive font-medium">
                  {uploadProgress.failedFiles} failed
                </span>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 justify-end pt-3 border-t border-border">
          <button
            type="button"
            disabled={isUploading}
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isUploading || selectedFiles.length === 0}
            onClick={startBulkUpload}
            className="px-4 py-1.5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
          >
            {isUploading ? (
              <>
                <RiLoader4Line className="animate-spin" />
                Uploading in Background...
              </>
            ) : (
              <>
                <RiUploadCloud2Line />
                Start Bulk Upload ({selectedFiles.length})
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
