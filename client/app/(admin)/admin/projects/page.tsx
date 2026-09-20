"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  RiBuildingLine,
  RiAddLine,
  RiDeleteBinLine,
  RiCheckDoubleLine,
  RiErrorWarningLine,
  RiEditLine,
  RiCloseLine,
  RiImageLine,
  RiVideoLine,
  RiMapPinLine,
  RiUserLine,
  RiCalendarLine,
  RiChatQuoteLine,
  RiTimeLine,
  RiEyeLine,
} from "react-icons/ri";
import { projectService } from "@/services/project.service";
import MultiImageUploader from "@/components/admin/multi-image-uploader";
import type { ProjectResponseDto, ProjectImageItem } from "@/types";

const schema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().optional(),
  category: z.string().min(2, "Category must be specified"),
  clientName: z.string().optional(),
  location: z.string().optional(),
  completionDate: z.string().optional(),
  status: z.string().optional(),
  videoUrl: z.string().url("Must be a valid URL").or(z.literal("")).optional(),
  clientReview: z.string().optional(),
  clientReviewerName: z.string().optional(),
  isPublished: z.boolean().optional(),
  isFeaturedReview: z.boolean().optional(),
});

type ProjectForm = z.infer<typeof schema>;

export default function AdminProjectsPage() {
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponseDto | null>(null);
  const [galleryImages, setGalleryImages] = useState<ProjectImageItem[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ProjectForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      category: "Project Design",
      status: "Completed",
      clientName: "",
      location: "",
      completionDate: "",
      videoUrl: "",
      clientReview: "",
      clientReviewerName: "",
      isPublished: true,
      isFeaturedReview: false,
    },
  });

  // Fetch all projects (including drafts/unpublished)
  const { data, isLoading } = useQuery({
    queryKey: ["admin-projects"],
    queryFn: () => projectService.getAll(false),
  });

  const projects: ProjectResponseDto[] = data?.data ?? [];

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (payload: Partial<ProjectResponseDto>) => projectService.create(payload),
    onSuccess: () => {
      toast.success("Project published successfully with all gallery photos!");
      queryClient.invalidateQueries({ queryKey: ["admin-projects"] });
      handleCloseModal();
    },
    onError: (err: Error) => toast.error(err.message || "Failed to create project"),
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<ProjectResponseDto> }) =>
      projectService.update(id, data),
    onSuccess: () => {
      toast.success("Project and gallery updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-projects"] });
      handleCloseModal();
    },
    onError: (err: Error) => toast.error(err.message || "Failed to update project"),
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => projectService.delete(id),
    onSuccess: () => {
      toast.success("Project deleted successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-projects"] });
    },
    onError: (err: Error) => toast.error(err.message || "Failed to delete project"),
  });

  const handleCloseModal = () => {
    setShowAddForm(false);
    setEditingProject(null);
    setGalleryImages([]);
    reset();
  };

  const handleStartCreate = () => {
    setEditingProject(null);
    setGalleryImages([]);
    reset({
      title: "",
      description: "",
      category: "Project Design",
      clientName: "",
      location: "",
      completionDate: "",
      status: "Completed",
      videoUrl: "",
      clientReview: "",
      clientReviewerName: "",
      isPublished: true,
      isFeaturedReview: false,
    });
    setShowAddForm(true);
  };

  const handleEditClick = (project: ProjectResponseDto) => {
    setEditingProject(project);

    // Parse existing gallery images
    let loadedGallery: ProjectImageItem[] = [];
    if (project.galleryImages && project.galleryImages.length > 0) {
      loadedGallery = project.galleryImages;
    } else if (project.secondaryImages) {
      try {
        const parsed = JSON.parse(project.secondaryImages);
        if (Array.isArray(parsed)) {
          loadedGallery = parsed.map((item: any, idx: number) => {
            if (typeof item === "string") {
              return {
                id: `img-${idx}`,
                url: item,
                title: `${project.title} - Photo ${idx + 1}`,
                isCover: idx === 0,
              };
            }
            return item;
          });
        }
      } catch {
        loadedGallery = project.secondaryImages
          .split(",")
          .filter(Boolean)
          .map((url, idx) => ({
            id: `img-${idx}`,
            url: url.trim(),
            title: `${project.title} - Photo ${idx + 1}`,
            isCover: idx === 0,
          }));
      }
    }

    // If no secondary images found but imageUrl exists, initialize with cover image
    if (loadedGallery.length === 0 && project.imageUrl) {
      loadedGallery = [
        {
          id: "cover-1",
          url: project.imageUrl,
          publicId: project.imagePublicId,
          title: `${project.title} - Main Cover`,
          isCover: true,
        },
      ];
    }

    setGalleryImages(loadedGallery);

    // Normalize category to one of the 5 standard categories
    let normalizedCategory = project.category || "Project Design";
    const catLower = normalizedCategory.toLowerCase();
    if (catLower.includes("web") || catLower.includes("software") || catLower.includes("development")) {
      normalizedCategory = "Web Design & Development";
    } else if (catLower.includes("interior") && catLower.includes("construction")) {
      normalizedCategory = "Interior Construction";
    } else if (catLower.includes("interior")) {
      normalizedCategory = "Interior Design";
    } else if (catLower.includes("construction")) {
      normalizedCategory = "Project Construction";
    } else {
      normalizedCategory = "Project Design";
    }

    // Populate form fields
    setValue("title", project.title || "");
    setValue("description", project.description || "");
    setValue("category", normalizedCategory);
    setValue("clientName", project.clientName || "");
    setValue("location", project.location || "");
    setValue(
      "completionDate",
      project.completionDate ? project.completionDate.split("T")[0] : ""
    );
    setValue("status", project.status || "Completed");
    setValue("videoUrl", project.videoUrl || "");
    setValue("clientReview", project.clientReview || "");
    setValue("clientReviewerName", project.clientReviewerName || "");
    setValue("isPublished", project.isPublished ?? true);
    setValue("isFeaturedReview", project.isFeaturedReview ?? false);
  };

  const onSubmit = (formData: ProjectForm) => {
    // Pick cover image or first image in gallery
    const coverImage = galleryImages.find((img) => img.isCover) || galleryImages[0];

    const payload: Partial<ProjectResponseDto> = {
      ...formData,
      imageUrl: coverImage ? coverImage.url : undefined,
      imagePublicId: coverImage ? coverImage.publicId : undefined,
      secondaryImages: galleryImages.length > 0 ? JSON.stringify(galleryImages) : undefined,
      completionDate: formData.completionDate ? new Date(formData.completionDate).toISOString() : undefined,
    };

    if (editingProject) {
      updateMutation.mutate({ id: editingProject.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const getGalleryCount = (project: ProjectResponseDto): number => {
    if (project.galleryImages && project.galleryImages.length > 0) {
      return project.galleryImages.length;
    }
    if (project.secondaryImages) {
      try {
        const parsed = JSON.parse(project.secondaryImages);
        if (Array.isArray(parsed)) return parsed.length;
      } catch {
        return project.secondaryImages.split(",").filter(Boolean).length;
      }
    }
    return project.imageUrl ? 1 : 0;
  };

  return (
    <div className="px-5 py-6 lg:px-8 space-y-8 bg-background min-h-screen">
      {/* Title Header welcome banner */}
      <div className="relative rounded-2xl overflow-hidden border border-border bg-card p-5 sm:p-6 blueprint-corners shadow-xs">
        <div className="blueprint-corners-inner" />
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-mono font-semibold uppercase tracking-wider">
                Portfolio Hub
              </span>
              <span className="text-xs text-muted-foreground font-mono tabular-nums">
                {projects.length} Total Projects
              </span>
            </div>
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-heading">
              Manage Showcase Projects & Multi-Photo Galleries
            </h1>
            <p className="text-muted-foreground text-xs font-sans mt-0.5 max-w-2xl">
              Publish site showcase projects, upload multiple high-res photos via drag & drop with custom titles, set cover images, and update project specifications.
            </p>
          </div>
          <button
            onClick={handleStartCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shadow-md shadow-primary/10 shrink-0 cursor-pointer"
          >
            <RiAddLine className="text-base" />
            <span>Create New Project</span>
          </button>
        </div>
      </div>

      {/* Create / Edit Form Modal */}
      {(showAddForm || editingProject) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="rounded-2xl border border-border bg-background p-6 space-y-6 shadow-2xl w-full max-w-4xl my-8 relative animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="space-y-0.5">
                <h3 className="font-bold text-base text-heading font-heading">
                  {editingProject ? "Edit Project Details & Gallery" : "Create New Portfolio Project"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Fill in project metadata and upload multiple photos with custom titles.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors cursor-pointer"
              >
                <RiCloseLine className="text-xl" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Primary Meta Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Title */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                    <RiBuildingLine className="text-primary text-xs" /> Project Title *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Navana Signature Luxury Tower"
                    {...register("title")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                  {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
                </div>

                {/* Category */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Category *</label>
                  <select
                    {...register("category")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  >
                    <option value="Project Design">Project Design (Civil / Architecture)</option>
                    <option value="Project Construction">Project Construction (Civil)</option>
                    <option value="Interior Design">Interior Design</option>
                    <option value="Interior Construction">Interior Construction</option>
                    <option value="Web Design & Development">Web Design &amp; Development (SWE)</option>
                  </select>
                  {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
                </div>

                {/* Status */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">Execution Status</label>
                  <select
                    {...register("status")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  >
                    <option value="Completed">Completed</option>
                    <option value="Ongoing">Under Construction / Ongoing</option>
                    <option value="Upcoming">Upcoming / In Planning</option>
                  </select>
                </div>

                {/* Location */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                    <RiMapPinLine className="text-rose-500 text-xs" /> Location / City
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Banani Block E, Dhaka, Bangladesh"
                    {...register("location")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>

                {/* Client Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                    <RiUserLine className="text-primary text-xs" /> Client / Owner Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ananta Real Estate Ltd."
                    {...register("clientName")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>

                {/* Completion Date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                    <RiCalendarLine className="text-primary text-xs" /> Handover / Completion Date
                  </label>
                  <input
                    type="date"
                    {...register("completionDate")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>

                {/* Video URL */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                    <RiVideoLine className="text-primary text-xs" /> Video Walkthrough URL (YouTube / Vimeo)
                  </label>
                  <input
                    type="text"
                    placeholder="https://www.youtube.com/watch?v=..."
                    {...register("videoUrl")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                  {errors.videoUrl && <p className="text-xs text-destructive">{errors.videoUrl.message}</p>}
                </div>
              </div>

              {/* ── MULTI-IMAGE GALLERY UPLOADER SECTION ─────────── */}
              <div className="pt-2 border-t border-border">
                <MultiImageUploader
                  images={galleryImages}
                  onChange={(updated) => setGalleryImages(updated)}
                  maxFiles={30}
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Architectural & Engineering Description (Optional)
                </label>
                <textarea
                  rows={4}
                  placeholder="Provide design rationale, structural highlights, materials used, etc. (Optional)"
                  {...register("description")}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
                />
                {errors.description && (
                  <p className="text-xs text-destructive">{errors.description.message}</p>
                )}
              </div>

              {/* Client Endorsement Testimonial (Optional) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border">
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                    <RiChatQuoteLine className="text-primary text-xs" /> Client Review / Feedback Quote (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="“Victory Design delivered an exceptional structural model with impeccable precision...”"
                    {...register("clientReview")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">
                    Reviewer Name & Designation
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Engr. Tanvir Ahmed, Managing Director"
                    {...register("clientReviewerName")}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>

                {/* Published Toggle */}
                <div className="flex flex-col gap-4 pt-6">
                  <div className="flex items-center gap-2">
                    <input
                      id="isPublished"
                      type="checkbox"
                      {...register("isPublished")}
                      className="w-4 h-4 text-primary border-border rounded focus:ring-primary/20 cursor-pointer"
                    />
                    <label
                      htmlFor="isPublished"
                      className="text-xs font-semibold text-foreground cursor-pointer"
                    >
                      Publish to live portfolio immediately
                    </label>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <input
                      id="isFeaturedReview"
                      type="checkbox"
                      {...register("isFeaturedReview")}
                      className="w-4 h-4 text-primary border-border rounded focus:ring-primary/20 cursor-pointer"
                    />
                    <label
                      htmlFor="isFeaturedReview"
                      className="text-xs font-semibold text-foreground cursor-pointer"
                    >
                      Feature this client review on the Homepage (Max 6)
                    </label>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-border justify-end">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-border hover:bg-muted transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md shadow-primary/15 cursor-pointer disabled:opacity-50"
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? "Saving Changes..."
                    : editingProject
                    ? "Update Project & Gallery"
                    : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Projects list */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-border p-6 flex gap-4 animate-pulse bg-background"
            >
              <div className="w-16 h-16 rounded-xl bg-muted shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-muted rounded w-1/2" />
                <div className="h-3 bg-muted rounded w-1/4" />
              </div>
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center bg-background max-w-lg mx-auto space-y-3">
          <RiBuildingLine className="text-5xl text-muted-foreground/30 mx-auto" />
          <h3 className="font-semibold text-lg text-heading">No showcase projects</h3>
          <p className="text-xs text-muted-foreground">
            Get started by creating your first showcase project with multiple high-definition photos.
          </p>
          <button
            onClick={handleStartCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shadow-xs cursor-pointer"
          >
            <RiAddLine /> Add First Project
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {projects.map((project) => {
            const photoCount = getGalleryCount(project);
            return (
              <div
                key={project.id}
                className="rounded-2xl border border-border bg-background p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-primary/40 hover:shadow-xs transition-all group"
              >
                {/* Project Info Left */}
                <div className="flex gap-4 items-center min-w-0 flex-1">
                  {/* Thumbnail */}
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-muted border border-border shrink-0 relative flex items-center justify-center">
                    {project.imageUrl ? (
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <RiBuildingLine className="text-2xl text-muted-foreground/40" />
                    )}
                  </div>

                  <div className="min-w-0 space-y-1 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-sm text-foreground truncate max-w-md">
                        {project.title}
                      </h3>
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border uppercase shrink-0 ${
                          project.isPublished
                            ? "bg-green-500/10 border-green-500/25 text-green-600"
                            : "bg-amber-500/10 border-amber-500/25 text-amber-600"
                        }`}
                      >
                        {project.isPublished ? "Published" : "Draft"}
                      </span>

                      {/* Photo count badge */}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/10 border border-primary/20 text-primary shrink-0">
                        <RiImageLine className="text-xs" />
                        {photoCount} Photo{photoCount !== 1 ? "s" : ""}
                      </span>

                      {project.status && (
                        <span className="text-[10px] font-mono text-muted-foreground px-2 py-0.5 rounded bg-muted border border-border/60">
                          {project.status}
                        </span>
                      )}
                      
                      {project.isFeaturedReview && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border uppercase shrink-0 bg-blue-500/10 border-blue-500/25 text-blue-600">
                          Featured Review
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                      <span className="font-medium text-foreground/80">{project.category}</span>
                      {project.location && (
                        <span className="flex items-center gap-1">
                          <RiMapPinLine className="text-rose-500 text-xs" />
                          {project.location}
                        </span>
                      )}
                      {project.clientName && (
                        <span className="flex items-center gap-1">
                          <RiUserLine className="text-xs" />
                          {project.clientName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions Right */}
                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/60 justify-end">
                  {/* Public Link */}
                  <a
                    href={`/projects/${project.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted border border-border rounded-xl transition-all"
                    title="View Live Page"
                  >
                    <RiEyeLine className="text-base" />
                  </a>

                  {/* Edit Button */}
                  <button
                    onClick={() => handleEditClick(project)}
                    className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/5 border border-border hover:border-primary/30 rounded-xl transition-all cursor-pointer"
                    title="Edit Project & Images"
                  >
                    <RiEditLine className="text-base" />
                  </button>

                  {/* Delete Button */}
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          `Are you sure you want to delete "${project.title}"? This action cannot be undone.`
                        )
                      ) {
                        deleteMutation.mutate(project.id);
                      }
                    }}
                    className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/5 border border-border hover:border-destructive/30 rounded-xl transition-all cursor-pointer"
                    title="Delete Project"
                  >
                    <RiDeleteBinLine className="text-base" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
