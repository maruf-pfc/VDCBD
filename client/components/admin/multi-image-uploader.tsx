"use client";

import { useState, useRef, ChangeEvent, DragEvent } from "react";
import Image from "next/image";
import { toast } from "sonner";
import {
  RiUploadCloud2Line,
  RiAddLine,
  RiDeleteBinLine,
  RiStarFill,
  RiStarLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiImageAddLine,
  RiLoader4Line,
  RiLinkM,
  RiCheckLine,
} from "react-icons/ri";
import { uploadService } from "@/services/upload.service";
import type { ProjectImageItem } from "@/types";

interface MultiImageUploaderProps {
  images: ProjectImageItem[];
  onChange: (images: ProjectImageItem[]) => void;
  maxFiles?: number;
}

export default function MultiImageUploader({
  images = [],
  onChange,
  maxFiles = 24,
}: MultiImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<{ id: string; name: string }[]>([]);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [customUrl, setCustomUrl] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clean filename to human-friendly title
  const formatFileNameToTitle = (filename: string): string => {
    const nameWithoutExt = filename.replace(/\.[^/.]+$/, "");
    return nameWithoutExt
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase())
      .trim();
  };

  const handleUploadFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (fileArray.length === 0) {
      toast.error("Please select valid image files (JPEG, PNG, WebP, etc.).");
      return;
    }

    if (images.length + fileArray.length > maxFiles) {
      toast.error(`Maximum ${maxFiles} images allowed per project.`);
      return;
    }

    const currentImages = [...images];

    for (const file of fileArray) {
      const tempId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const autoTitle = formatFileNameToTitle(file.name);

      setUploadingFiles((prev) => [...prev, { id: tempId, name: autoTitle }]);

      try {
        const response = await uploadService.uploadFile(file, "victory/projects");
        if (response.success && response.data) {
          const newImage: ProjectImageItem = {
            id: tempId,
            url: response.data.url,
            publicId: response.data.publicId,
            title: autoTitle,
            isCover: currentImages.length === 0, // First image is cover by default
            order: currentImages.length + 1,
          };
          currentImages.push(newImage);
          onChange([...currentImages]);
          toast.success(`Uploaded: ${autoTitle}`);
        } else {
          toast.error(`Failed to upload ${file.name}`);
        }
      } catch (err: any) {
        toast.error(err.message || `Failed to upload ${file.name}`);
      } finally {
        setUploadingFiles((prev) => prev.filter((item) => item.id !== tempId));
      }
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUploadFiles(e.dataTransfer.files);
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleUploadFiles(e.target.files);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleTitleChange = (index: number, newTitle: string) => {
    const updated = [...images];
    updated[index] = { ...updated[index], title: newTitle };
    onChange(updated);
  };

  const handleSetCover = (index: number) => {
    const updated = images.map((img, idx) => ({
      ...img,
      isCover: idx === index,
    }));
    onChange(updated);
    toast.success(`Cover image set to "${images[index].title || "Image " + (index + 1)}"`);
  };

  const handleRemoveImage = (index: number) => {
    const toRemove = images[index];
    const updated = images.filter((_, idx) => idx !== index);
    
    // If the removed image was cover, set the first remaining image as cover
    if (toRemove.isCover && updated.length > 0) {
      updated[0].isCover = true;
    }
    onChange(updated);
    toast.info("Image removed from project gallery.");
  };

  const handleMove = (index: number, direction: "left" | "right") => {
    const targetIndex = direction === "left" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const updated = [...images];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);
    onChange(updated);
  };

  const handleAddCustomUrl = () => {
    if (!customUrl.trim()) return;
    try {
      new URL(customUrl);
    } catch {
      toast.error("Please enter a valid image URL.");
      return;
    }

    const title = customTitle.trim() || `Gallery Image ${images.length + 1}`;
    const newImage: ProjectImageItem = {
      id: `${Date.now()}`,
      url: customUrl.trim(),
      title,
      isCover: images.length === 0,
      order: images.length + 1,
    };

    onChange([...images, newImage]);
    setCustomUrl("");
    setCustomTitle("");
    setShowUrlInput(false);
    toast.success("External image link added!");
  };

  return (
    <div className="space-y-4">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Header Info */}
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <label className="text-xs font-bold text-heading uppercase font-heading tracking-wider flex items-center gap-1.5">
            <RiImageAddLine className="text-primary text-sm" />
            Project Multi-Image Gallery
          </label>
          <p className="text-[11px] text-muted-foreground">
            Upload high-resolution showcase photos. Drag and drop, rename titles, or set a cover image.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowUrlInput(!showUrlInput)}
            className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground hover:text-foreground px-2 py-1 rounded-lg border border-border hover:bg-muted transition-colors cursor-pointer"
          >
            <RiLinkM className="text-xs" />
            <span>Add by URL</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold font-heading uppercase tracking-wider hover:opacity-95 shadow-xs transition-all cursor-pointer"
          >
            <RiAddLine className="text-sm" />
            <span>+ Add Image</span>
          </button>
        </div>
      </div>

      {/* Optional Add by URL Drawer */}
      {showUrlInput && (
        <div className="p-3 rounded-xl bg-muted/40 border border-border/80 flex flex-col sm:flex-row gap-2 items-center animate-in slide-in-from-top-2 duration-150">
          <input
            type="text"
            placeholder="https://images.unsplash.com/..."
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            className="flex-1 w-full px-3 py-1.5 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <input
            type="text"
            placeholder="Image Name/Title (e.g. Master Bedroom)"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            className="w-full sm:w-56 px-3 py-1.5 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <button
            type="button"
            onClick={handleAddCustomUrl}
            className="w-full sm:w-auto px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer shrink-0"
          >
            Add
          </button>
        </div>
      )}

      {/* Drag & Drop Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center transition-all cursor-pointer ${
          isDragging
            ? "border-primary bg-primary/5 scale-[0.99]"
            : "border-border/80 hover:border-primary/50 hover:bg-muted/30 bg-muted/10"
        }`}
      >
        <div className="flex flex-col items-center justify-center space-y-2 pointer-events-none">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-xs">
            <RiUploadCloud2Line className="text-2xl animate-pulse" />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-heading font-heading">
              Drag & drop multiple images here, or <span className="text-primary underline">browse</span>
            </p>
            <p className="text-[11px] text-muted-foreground font-mono">
              Supports JPEG, PNG, WEBP, AVIF (Stored in Cloudinary)
            </p>
          </div>
        </div>
      </div>

      {/* In-Flight Uploading Indicator Cards */}
      {uploadingFiles.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {uploadingFiles.map((file) => (
            <div
              key={file.id}
              className="p-3 rounded-xl border border-primary/30 bg-primary/5 flex items-center gap-3 animate-pulse"
            >
              <RiLoader4Line className="text-primary text-lg animate-spin shrink-0" />
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-mono text-primary uppercase font-bold block">
                  Uploading to Cloudinary...
                </span>
                <p className="text-xs font-semibold text-heading truncate">{file.name}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Uploaded Image Cards List */}
      {images.length > 0 ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground px-1">
            <span>{images.length} Image{images.length > 1 ? "s" : ""} Attached</span>
            <span>⭐ = Main Cover Image</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {images.map((img, idx) => (
              <div
                key={img.id || idx}
                className={`group relative rounded-xl border p-2.5 bg-card transition-all space-y-2 shadow-xs ${
                  img.isCover
                    ? "border-primary ring-2 ring-primary/20 shadow-sm"
                    : "border-border/80 hover:border-border"
                }`}
              >
                {/* Thumbnail Preview & Badges */}
                <div className="relative aspect-video rounded-lg overflow-hidden bg-muted border border-border/50">
                  <img
                    src={img.url}
                    alt={img.title || `Project Image ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />

                  {/* Cover Photo Badge */}
                  {img.isCover && (
                    <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[9px] font-mono font-bold flex items-center gap-1 shadow-md">
                      <RiStarFill className="text-[10px]" />
                      <span>COVER</span>
                    </div>
                  )}

                  {/* Quick Actions Overlay */}
                  <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                    {/* Make Cover Button */}
                    {!img.isCover && (
                      <button
                        type="button"
                        onClick={() => handleSetCover(idx)}
                        title="Set as Main Cover"
                        className="p-1 rounded-md bg-black/60 hover:bg-primary text-white text-xs transition-colors cursor-pointer"
                      >
                        <RiStarLine />
                      </button>
                    )}

                    {/* Delete Button */}
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      title="Remove Image"
                      className="p-1 rounded-md bg-black/60 hover:bg-destructive text-white text-xs transition-colors cursor-pointer"
                    >
                      <RiDeleteBinLine />
                    </button>
                  </div>

                  {/* Reorder Buttons */}
                  <div className="absolute bottom-1.5 right-1.5 flex items-center gap-0.5 bg-black/60 rounded-md p-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, "left")}
                      title="Move Up"
                      className="p-0.5 text-white hover:text-primary disabled:opacity-30 disabled:hover:text-white cursor-pointer"
                    >
                      <RiArrowLeftSLine className="text-xs" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => handleMove(idx, "right")}
                      title="Move Down"
                      className="p-0.5 text-white hover:text-primary disabled:opacity-30 disabled:hover:text-white cursor-pointer"
                    >
                      <RiArrowRightSLine className="text-xs" />
                    </button>
                  </div>
                </div>

                {/* Editable Image Name / Title Input */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                    <span>Photo Name #{idx + 1}</span>
                    {img.isCover ? (
                      <span className="text-primary font-bold">Primary</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetCover(idx)}
                        className="hover:text-primary underline cursor-pointer"
                      >
                        Set Cover
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={img.title || ""}
                    onChange={(e) => handleTitleChange(idx, e.target.value)}
                    placeholder="e.g. Master Bedroom & Wardrobe"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border/60 p-4 text-center text-xs text-muted-foreground">
          No images uploaded yet. Click <strong>+ Add Image</strong> or drag and drop files above.
        </div>
      )}
    </div>
  );
}
