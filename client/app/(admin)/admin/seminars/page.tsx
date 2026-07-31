"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  RiCalendarEventLine,
  RiAddLine,
  RiDeleteBinLine,
  RiEditLine,
  RiCloseLine,
  RiInformationLine,
  RiExternalLinkLine,
  RiTimeLine,
  RiMapPinLine,
} from "react-icons/ri";
import { seminarService } from "@/services/seminar.service";
import type { SeminarResponseDto } from "@/types";

const schema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  titleBn: z.string().optional(),
  dateText: z.string().min(2, "Date text is required"),
  dateTextBn: z.string().optional(),
  timeText: z.string().min(2, "Time text is required"),
  timeTextBn: z.string().optional(),
  location: z.string().min(2, "Location is required"),
  locationBn: z.string().optional(),
  isFree: z.boolean(),
  formUrl: z.string().url("Must be a valid Google Form or registration URL"),
  statusText: z.string().optional(),
  statusTextBn: z.string().optional(),
  displayOrder: z.coerce.number(),
  isActive: z.boolean(),
});

type SeminarForm = z.infer<typeof schema>;

export default function AdminSeminarsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<SeminarResponseDto | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<SeminarForm>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      title: "",
      titleBn: "",
      dateText: "10 July 2026",
      dateTextBn: "১০ জুলাই ২০২৬",
      timeText: "9:00 PM",
      timeTextBn: "৯:০০ PM",
      location: "ONLINE",
      locationBn: "অনলাইন",
      isFree: true,
      formUrl: "",
      statusText: "Seminar time is coming soon 🎉",
      statusTextBn: "Seminar time is coming soon 🎉",
      isActive: true,
      displayOrder: 0,
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ["admin-seminars"],
    queryFn: () => seminarService.getAll(false),
  });

  const seminars: SeminarResponseDto[] = data?.data ?? [];

  const createMutation = useMutation({
    mutationFn: (d: SeminarForm) => seminarService.create(d),
    onSuccess: () => {
      toast.success("Seminar session created successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-seminars"] });
      queryClient.invalidateQueries({ queryKey: ["seminars"] });
      closeForm();
    },
    onError: (err: any) => {
      toast.error(err?.message || err?.response?.data?.message || "Failed to create seminar session.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: SeminarForm }) =>
      seminarService.update(id, data),
    onSuccess: () => {
      toast.success("Seminar session updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-seminars"] });
      queryClient.invalidateQueries({ queryKey: ["seminars"] });
      closeForm();
    },
    onError: (err: any) => {
      toast.error(err?.message || err?.response?.data?.message || "Failed to update seminar session.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => seminarService.delete(id),
    onSuccess: () => {
      toast.success("Seminar session deleted!");
      queryClient.invalidateQueries({ queryKey: ["admin-seminars"] });
      queryClient.invalidateQueries({ queryKey: ["seminars"] });
    },
    onError: () => toast.error("Failed to delete seminar session."),
  });

  const openCreate = () => {
    setEditing(null);
    reset({
      title: "",
      titleBn: "",
      dateText: "10 July 2026",
      dateTextBn: "১০ জুলাই ২০২৬",
      timeText: "9:00 PM",
      timeTextBn: "৯:০০ PM",
      location: "ONLINE",
      locationBn: "অনলাইন",
      isFree: true,
      formUrl: "",
      statusText: "Seminar time is coming soon 🎉",
      statusTextBn: "Seminar time is coming soon 🎉",
      isActive: true,
      displayOrder: (seminars.length + 1),
    });
    setShowForm(true);
  };

  const openEdit = (item: SeminarResponseDto) => {
    setEditing(item);
    setValue("title", item.title);
    setValue("titleBn", item.titleBn || "");
    setValue("dateText", item.dateText);
    setValue("dateTextBn", item.dateTextBn || "");
    setValue("timeText", item.timeText);
    setValue("timeTextBn", item.timeTextBn || "");
    setValue("location", item.location);
    setValue("locationBn", item.locationBn || "");
    setValue("isFree", item.isFree);
    setValue("formUrl", item.formUrl);
    setValue("statusText", item.statusText || "");
    setValue("statusTextBn", item.statusTextBn || "");
    setValue("isActive", item.isActive);
    setValue("displayOrder", item.displayOrder);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    reset();
  };

  const onSubmit = (formData: SeminarForm) => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  return (
    <div className="px-5 py-6 lg:px-6 space-y-6 bg-[#FAFAFA] dark:bg-background min-h-screen">
      {/* Header Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-primary/25 bg-gradient-to-br from-primary/5 via-secondary/5 to-transparent p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <span className="inline-flex px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary text-[10px] font-mono font-bold uppercase tracking-wider">
              Seminar Manager
            </span>
            <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-heading">
              Manage Free & Paid Sessions (Seminars)
            </h1>
            <p className="text-muted-foreground text-xs mt-0.5">
              Create and update seminar schedules, set Google Form registration links, and toggle homepage visibility.
            </p>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all shadow-md shadow-primary/10 shrink-0 cursor-pointer"
          >
            <RiAddLine className="text-base" /> Add New Seminar
          </button>
        </div>
      </div>

      {/* Info Tip Box */}
      <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs text-primary shadow-xs">
        <RiInformationLine className="mt-0.5 shrink-0 text-base" />
        <span>
          Set the <strong>Google Form / Registration URL</strong> for each seminar session. Users who click <strong>"Join Now / যোগ দিন"</strong> on the homepage will be directed to your specified Google Form URL.
        </span>
      </div>

      {/* Form Drawer / Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card border border-border rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-border pb-4">
              <h2 className="font-heading font-bold text-lg text-heading flex items-center gap-2">
                <RiCalendarEventLine className="text-primary" />
                {editing ? "Edit Seminar Session" : "Create New Seminar Session"}
              </h2>
              <button
                onClick={closeForm}
                className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <RiCloseLine className="text-xl" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Title (EN) */}
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-bold text-heading">Title (English) *</label>
                  <input
                    {...register("title")}
                    type="text"
                    placeholder="e.g. RCC Building Structural Analysis Mastercourse"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                  {errors.title && <p className="text-[11px] text-destructive">{errors.title.message}</p>}
                </div>

                {/* Title (BN) */}
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-bold text-heading">Title (Bangla / বাংলা)</label>
                  <input
                    {...register("titleBn")}
                    type="text"
                    placeholder="যেমন: আরসিসি বিল্ডিং স্ট্রাকচারাল এনালাইসিস মাস্টারকোর্স"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>

                {/* Date Text (EN) */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-heading">Date Text (EN) *</label>
                  <input
                    {...register("dateText")}
                    type="text"
                    placeholder="e.g. 10 July 2026"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                  {errors.dateText && <p className="text-[11px] text-destructive">{errors.dateText.message}</p>}
                </div>

                {/* Date Text (BN) */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-heading">Date Text (Bangla / বাংলা)</label>
                  <input
                    {...register("dateTextBn")}
                    type="text"
                    placeholder="যেমন: ১০ জুলাই ২০২৬"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>

                {/* Time Text (EN) */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-heading">Time Text (EN) *</label>
                  <input
                    {...register("timeText")}
                    type="text"
                    placeholder="e.g. 9:00 PM"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                  {errors.timeText && <p className="text-[11px] text-destructive">{errors.timeText.message}</p>}
                </div>

                {/* Time Text (BN) */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-heading">Time Text (Bangla / বাংলা)</label>
                  <input
                    {...register("timeTextBn")}
                    type="text"
                    placeholder="যেমন: ৯:০০ PM"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>

                {/* Location */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-heading">Location (EN)</label>
                  <input
                    {...register("location")}
                    type="text"
                    placeholder="e.g. ONLINE"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>

                {/* Location (BN) */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-heading">Location (Bangla / বাংলা)</label>
                  <input
                    {...register("locationBn")}
                    type="text"
                    placeholder="যেমন: অনলাইন"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>

                {/* Google Form Link */}
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-bold text-heading">Google Form / Registration URL *</label>
                  <input
                    {...register("formUrl")}
                    type="url"
                    placeholder="https://docs.google.com/forms/d/e/..."
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs font-mono focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                  {errors.formUrl && <p className="text-[11px] text-destructive">{errors.formUrl.message}</p>}
                  <p className="text-[11px] text-muted-foreground">This is the link users visit when clicking "Join Now / যোগ দিন".</p>
                </div>

                {/* Status Badge Text (EN) */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-heading">Status Badge (EN)</label>
                  <input
                    {...register("statusText")}
                    type="text"
                    placeholder="Seminar time is coming soon 🎉"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>

                {/* Status Badge Text (BN) */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-heading">Status Badge (Bangla)</label>
                  <input
                    {...register("statusTextBn")}
                    type="text"
                    placeholder="Seminar time is coming soon 🎉"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>

                {/* Session Type (Free / Paid) */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-heading">Session Type</label>
                  <select
                    {...register("isFree", {
                      setValueAs: (v) => v === "true" || v === true,
                    })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  >
                    <option value="true">FREE (ফ্রি)</option>
                    <option value="false">PAID (পেইড)</option>
                  </select>
                </div>

                {/* Display Order */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-heading">Display Order</label>
                  <input
                    {...register("displayOrder")}
                    type="number"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>

                {/* Is Active */}
                <div className="sm:col-span-2 flex items-center gap-2 pt-2">
                  <input
                    {...register("isActive")}
                    type="checkbox"
                    id="isActiveCheck"
                    className="w-4 h-4 rounded text-primary border-border focus:ring-primary cursor-pointer"
                  />
                  <label htmlFor="isActiveCheck" className="text-xs font-bold text-heading cursor-pointer">
                    Active / Published on Homepage
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 rounded-lg border border-border text-xs font-bold hover:bg-muted transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {editing ? "Save Changes" : "Create Session"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Seminars List Table / Cards */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-muted-foreground font-mono bg-card rounded-2xl border border-border">
          Loading seminar sessions...
        </div>
      ) : seminars.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-card space-y-3">
          <RiCalendarEventLine className="text-4xl text-muted-foreground/40 mx-auto" />
          <h3 className="font-heading font-bold text-sm text-heading">No Seminar Sessions Found</h3>
          <p className="text-xs text-muted-foreground">Click "Add New Seminar" above to create your first session.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {seminars.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-border bg-card p-5 shadow-sm hover:border-primary/30 transition-all space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Left Date / Time Badge & Title */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1">
                  <div className="px-4 py-3 rounded-xl bg-primary/10 border border-primary/20 text-primary text-center shrink-0 min-w-[130px]">
                    <p className="text-xs font-bold font-heading">{item.dateText}</p>
                    {item.dateTextBn && <p className="text-[10px] font-sans opacity-80">{item.dateTextBn}</p>}
                    <div className="flex items-center justify-center gap-1 text-[11px] font-mono mt-1 pt-1 border-t border-primary/20">
                      <RiTimeLine className="text-xs" />
                      <span>{item.timeText}</span>
                    </div>
                  </div>

                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${item.isFree ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-amber-500/10 text-amber-600 border border-amber-500/20"}`}>
                        {item.isFree ? "FREE (ফ্রি)" : "PAID (পেইড)"}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-muted text-muted-foreground text-[10px] font-mono font-bold flex items-center gap-1 border border-border">
                        <RiMapPinLine className="text-xs" />
                        {item.location}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${item.isActive ? "bg-primary/10 text-primary border border-primary/20" : "bg-muted text-muted-foreground border border-border"}`}>
                        {item.isActive ? "ACTIVE" : "HIDDEN"}
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground">Order: {item.displayOrder}</span>
                    </div>

                    <h3 className="font-heading font-bold text-base text-heading">
                      {item.title}
                    </h3>
                    {item.titleBn && (
                      <p className="text-xs text-muted-foreground font-sans">
                        {item.titleBn}
                      </p>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase shrink-0">Form Link:</span>
                      <a
                        href={item.formUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-primary hover:underline inline-flex items-center gap-1 truncate max-w-md"
                      >
                        {item.formUrl} <RiExternalLinkLine className="shrink-0" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Right Action buttons */}
                <div className="flex items-center gap-2 self-end md:self-center shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-border/60">
                  <button
                    onClick={() => openEdit(item)}
                    className="p-2.5 rounded-xl border border-border bg-background hover:bg-primary/10 hover:text-primary transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="Edit Session"
                  >
                    <RiEditLine className="text-base" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Are you sure you want to delete this seminar session?")) {
                        deleteMutation.mutate(item.id);
                      }
                    }}
                    disabled={deleteMutation.isPending}
                    className="p-2.5 rounded-xl border border-destructive/30 bg-background text-destructive hover:bg-destructive/10 transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="Delete Session"
                  >
                    <RiDeleteBinLine className="text-base" />
                    <span>Delete</span>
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
