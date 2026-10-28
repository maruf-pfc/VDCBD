"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  RiBox3Line,
  RiAddLine,
  RiDeleteBinLine,
  RiCheckDoubleLine,
  RiErrorWarningLine,
  RiEditLine,
  RiCloseLine,
  RiInformationLine,
} from "react-icons/ri";
import { serviceService } from "@/services/service.service";
import type { ServiceResponseDto } from "@/types";

const schema = z.object({
  title: z.string().min(2, "Title is required"),
  subtitle: z.string().min(2, "Subtitle is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  category: z.string().optional(),
  iconName: z.string().optional(),
  learnMoreUrl: z.string().optional(),
  imageUrl: z.string().optional(),
  features: z.string().optional(),
  workflowSteps: z.string().optional(),
  displayOrder: z.coerce.number(),
  completedProjects: z.string().optional(),
  isPublished: z.boolean(),
});

type ServiceForm = z.infer<typeof schema>;

const ICON_OPTIONS = [
  { value: "cube",         label: "Cube (3D Modeling)" },
  { value: "beam",         label: "Beam (Structural)" },
  { value: "settings",     label: "Settings (MEP)" },
  { value: "network",      label: "Network (Coordination)" },
  { value: "architecture", label: "Architecture" },
  { value: "interior",     label: "Interior Design" },
  { value: "construction", label: "Construction" },
  { value: "code",         label: "Code (Web Development / Full-Stack)" },
  { value: "cms",          label: "CMS (WordPress / Webflow)" },
  { value: "automation",   label: "Automation (n8n / AI Webhooks)" },
];

export default function AdminServicesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ServiceResponseDto | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ServiceForm>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      title: "",
      subtitle: "",
      description: "",
      category: "",
      iconName: "",
      learnMoreUrl: "",
      imageUrl: "",
      features: "",
      workflowSteps: "",
      isPublished: false,
      displayOrder: 0,
      completedProjects: "",
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ["admin-services"],
    queryFn: () => serviceService.getAll(false),
    staleTime: 0,
    refetchOnMount: true,
  });

  const services: ServiceResponseDto[] = data?.data ?? [];

  const createMutation = useMutation({
    mutationFn: (d: ServiceForm) =>
      serviceService.create({
        ...d,
        features: d.features ? d.features.trim() : "",
        workflowSteps: d.workflowSteps ? d.workflowSteps.trim() : "",
      }),
    onSuccess: () => {
      toast.success("Service created successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-services"] });
      queryClient.invalidateQueries({ queryKey: ["services"] });
      reset();
      setShowForm(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ServiceForm }) =>
      serviceService.update(id, {
        ...data,
        features: data.features ? data.features.trim() : "",
        workflowSteps: data.workflowSteps ? data.workflowSteps.trim() : "",
      }),
    onSuccess: () => {
      toast.success("Service updated!");
      queryClient.invalidateQueries({ queryKey: ["admin-services"] });
      queryClient.invalidateQueries({ queryKey: ["services"] });
      setEditing(null);
      reset();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => serviceService.delete(id),
    onSuccess: () => {
      toast.success("Service deleted.");
      queryClient.invalidateQueries({ queryKey: ["admin-services"] });
      queryClient.invalidateQueries({ queryKey: ["services"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const openEdit = (svc: ServiceResponseDto) => {
    setEditing(svc);
    setValue("title", svc.title);
    setValue("subtitle", svc.subtitle);
    setValue("description", svc.description);
    setValue("category", svc.category ?? "");
    setValue("iconName", svc.iconName ?? "");
    setValue("learnMoreUrl", svc.learnMoreUrl ?? "");
    setValue("imageUrl", svc.imageUrl ?? "");
    setValue("features", svc.features.join(" | "));
    setValue("workflowSteps", svc.workflowSteps.join(" | "));
    setValue("displayOrder", svc.displayOrder);
    setValue("completedProjects", svc.completedProjects ?? "");
    setValue("isPublished", svc.isPublished);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    reset();
  };

  return (
    <div className="px-5 py-6 lg:px-6 space-y-8 bg-background min-h-screen">
      {/* Header */}
      <div className="relative rounded-2xl overflow-hidden border border-border bg-card p-4 sm:p-6 blueprint-corners shadow-xs">
        <div className="blueprint-corners-inner" />
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <span className="inline-flex px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-mono font-semibold uppercase tracking-wider">
              Service Manager
            </span>
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-heading">
              Manage Services
            </h1>
            <p className="text-muted-foreground text-xs mt-0.5">
              Create and manage all service offerings shown on the public Services page.
            </p>
          </div>
          <button
            id="admin-add-service-btn"
            onClick={() => { setShowForm(!showForm); setEditing(null); reset(); }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shadow-md shadow-primary/10 shrink-0 cursor-pointer"
          >
            <RiAddLine /> Add Service
          </button>
        </div>
      </div>

      {/* Helper tip */}
      <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs text-primary">
        <RiInformationLine className="mt-0.5 shrink-0 text-base" />
        <span>
          <strong>Features</strong> and <strong>Workflow Steps</strong> are entered as pipe-separated values. Example:{" "}
          <code className="font-mono bg-primary/10 px-1 rounded">LOD 100–500 models | COBie data integration | Clash detection ready</code>
        </span>
      </div>

      {/* Create / Edit Modal */}
      {(showForm || editing) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <form
            id="admin-service-form"
            onSubmit={handleSubmit((d) => {
              if (editing) {
                updateMutation.mutate({ id: editing.id, data: d });
              } else {
                createMutation.mutate(d);
              }
            })}
            className="rounded-2xl border border-border bg-background p-6 space-y-5 shadow-2xl w-full max-w-2xl my-8 relative animate-in fade-in zoom-in-95 duration-200"
          >
            {/* Form header */}
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-bold text-base">
                {editing ? "Edit Service" : "New Service Offering"}
              </h3>
              <button
                type="button"
                onClick={closeForm}
                className="p-1 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted"
              >
                <RiCloseLine className="text-lg" />
              </button>
            </div>

            {/* Grid fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Title *</label>
                <input
                  id="service-title"
                  type="text"
                  placeholder="e.g. Revit Modeling"
                  {...register("title")}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
                {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
              </div>

              {/* Subtitle */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Subtitle *</label>
                <input
                  id="service-subtitle"
                  type="text"
                  placeholder="e.g. Intelligent 3D Models"
                  {...register("subtitle")}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
                {errors.subtitle && <p className="text-xs text-destructive">{errors.subtitle.message}</p>}
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Category</label>
                <input
                  id="service-category"
                  type="text"
                  placeholder="e.g. Architectural, Structural, MEP"
                  {...register("category")}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>

              {/* Icon */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Icon</label>
                <select
                  id="service-icon"
                  {...register("iconName")}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
                >
                  <option value="">— Select icon —</option>
                  {ICON_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>

              {/* Image URL */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Image URL</label>
                <input
                  id="service-image-url"
                  type="text"
                  placeholder="https://..."
                  {...register("imageUrl")}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>

              {/* Learn More URL */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Learn More URL</label>
                <input
                  id="service-learn-more"
                  type="text"
                  placeholder="/services/revit-modeling"
                  {...register("learnMoreUrl")}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>

              {/* Display Order */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">Display Order</label>
                <input
                  id="service-order"
                  type="number"
                  min={0}
                  {...register("displayOrder")}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>

              {/* Completed Projects Count */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Completed Projects <span className="font-normal text-muted-foreground/70">(e.g. 45+, 38+, 25+)</span>
                </label>
                <input
                  id="service-completed-projects"
                  type="text"
                  placeholder="e.g. 45+"
                  {...register("completedProjects")}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>

              {/* Publish toggle */}
              <div className="flex items-center gap-2 pt-6">
                <input
                  id="service-published"
                  type="checkbox"
                  {...register("isPublished")}
                  className="w-4 h-4 text-primary border-border rounded focus:ring-primary/20 cursor-pointer"
                />
                <label htmlFor="service-published" className="text-xs font-semibold text-muted-foreground cursor-pointer">
                  Publish immediately
                </label>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">Description *</label>
              <textarea
                id="service-description"
                rows={3}
                placeholder="Describe the service offering in detail…"
                {...register("description")}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
              />
              {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
            </div>

            {/* Features */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Features <span className="font-normal text-muted-foreground/70">(pipe-separated)</span>
              </label>
              <input
                id="service-features"
                type="text"
                placeholder="LOD 100–500 models | COBie data integration | Parametric families"
                {...register("features")}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
            </div>

            {/* Workflow Steps */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Workflow Steps <span className="font-normal text-muted-foreground/70">(pipe-separated, in order)</span>
              </label>
              <input
                id="service-workflow"
                type="text"
                placeholder="Client Brief & Standards | Template Setup | Modeling | QA/QC & Delivery"
                {...register("workflowSteps")}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-1 justify-end">
              <button
                type="button"
                onClick={closeForm}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-border hover:bg-muted transition-all"
              >
                Cancel
              </button>
              <button
                id="service-form-submit"
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md shadow-primary/15 disabled:opacity-60"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? "Saving…"
                  : editing
                  ? "Save Changes"
                  : "Create Service"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Category Filter Pills */}
      {!isLoading && services.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {["all", "Web & Software", "Design", "Structural", "MEP", "Coordination", "Interior", "Estimation", "Supervision", "Detailing"].map((cat) => {
            const count = cat === "all" ? services.length : services.filter(s => (s.category || "").toLowerCase().includes(cat.toLowerCase())).length;
            if (cat !== "all" && count === 0) return null;
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted text-muted-foreground hover:text-foreground border border-border"
                }`}
              >
                {cat === "all" ? "All Services" : cat} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-border p-6 flex gap-4 animate-pulse bg-background">
              <div className="w-12 h-12 rounded-xl bg-muted shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-muted rounded w-1/2" />
                <div className="h-3 bg-muted rounded w-1/4" />
              </div>
            </div>
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center bg-background max-w-lg mx-auto">
          <RiBox3Line className="text-5xl text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="font-semibold text-lg">No services yet</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Click &ldquo;Add Service&rdquo; to create your first service offering.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {services
            .filter(svc => {
              if (selectedCategory === "all") return true;
              return (svc.category || "").toLowerCase().includes(selectedCategory.toLowerCase());
            })
            .sort((a, b) => a.displayOrder - b.displayOrder)
            .map((svc) => (
              <div
                key={svc.id}
                className="rounded-2xl border border-border bg-background p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-primary/30 transition-all"
              >
                <div className="flex gap-4 items-center min-w-0">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border text-lg font-bold font-mono ${
                      svc.isPublished
                        ? "bg-green-500/10 border-green-500/20 text-green-500"
                        : "bg-muted/80 border-border text-muted-foreground/50"
                    }`}
                  >
                    {svc.isPublished ? (
                      <RiCheckDoubleLine className="text-xl" />
                    ) : (
                      <RiErrorWarningLine className="text-lg" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-sm text-foreground truncate">{svc.title}</h3>
                      {svc.category && (
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold border bg-primary/5 border-primary/20 text-primary shrink-0 whitespace-nowrap">
                          {svc.category}
                        </span>
                      )}
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border uppercase shrink-0 ${
                          svc.isPublished
                            ? "bg-green-500/10 border-green-500/25 text-green-500"
                            : "bg-muted border-border text-muted-foreground"
                        }`}
                      >
                        {svc.isPublished ? "Published" : "Draft"}
                      </span>
                      {svc.completedProjects && (
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold border font-mono bg-sky-500/10 border-sky-500/25 text-sky-600 dark:text-sky-400 shrink-0">
                          {svc.completedProjects} Projects
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{svc.subtitle}</p>
                    {svc.features.length > 0 && (
                      <p className="text-xs text-muted-foreground/60 mt-0.5 truncate">
                        {svc.features.slice(0, 3).join(" · ")}
                        {svc.features.length > 3 && " …"}
                      </p>
                    )}
                  </div>
                </div>

                {/* Order badge + actions */}
                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/60 justify-between sm:justify-end">
                  <span className="text-[10px] font-mono text-muted-foreground border border-border px-2 py-1 rounded-lg">
                    Order: {svc.displayOrder}
                  </span>
                  <div className="flex gap-1">
                    <button
                      id={`edit-service-${svc.id}`}
                      onClick={() => openEdit(svc)}
                      className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/5 border border-border hover:border-primary/20 rounded-xl transition-all"
                      title="Edit Service"
                    >
                      <RiEditLine className="text-base" />
                    </button>
                    <button
                      id={`delete-service-${svc.id}`}
                      onClick={() => {
                        if (confirm(`Delete "${svc.title}"?`)) {
                          deleteMutation.mutate(svc.id);
                        }
                      }}
                      className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/5 border border-border hover:border-destructive/20 rounded-xl transition-all"
                      title="Delete Service"
                    >
                      <RiDeleteBinLine className="text-base" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
