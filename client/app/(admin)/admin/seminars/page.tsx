"use client";

import * as React from "react";
import { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  RiCalendarEventLine,
  RiTimeLine,
  RiMapPinLine,
  RiAddLine,
  RiCloseLine,
  RiExternalLinkLine,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiSearchLine,
  RiArrowRightSLine,
  RiMore2Fill,
  RiEditLine,
  RiDeleteBinLine,
  RiUserLine,
  RiTeamLine,
  RiPriceTag3Line,
  RiLinkedinBoxFill,
  RiUploadCloud2Line,
  RiRefreshLine,
  RiArrowLeftSLine,
} from "react-icons/ri";
import { seminarService } from "@/services/seminar.service";
import { uploadService } from "@/services/upload.service";
import type {
  SeminarResponseDto,
  SeminarFilterParams,
  SeminarSpeaker,
} from "@/types";

// ── Native Sparkline Component ──
function Sparkline({ data, color }: { data: number[]; color: string }) {
  const points = data && data.length >= 2 ? data : [2, 4, 6, 8, 9, 12, 10];
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const range = max - min || 1;
  const width = 64;
  const height = 28;
  const padding = 3;

  const coords = points.map((val, idx) => {
    const x = padding + (idx / (points.length - 1)) * (width - padding * 2);
    const y = height - padding - ((val - min) / range) * (height - padding * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <svg className="w-16 h-7 overflow-visible shrink-0" viewBox={`0 0 ${width} ${height}`}>
      <path
        d={`M ${coords.join(" L ")}`}
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ── Helper: Parse Date for Card Badge ──
function parseDateCard(dateStr?: string | null): { month: string; day: string; year: string } {
  if (!dateStr) return { month: "APR", day: "24", year: "2025" };
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    return {
      month: d.toLocaleString("en-US", { month: "short" }).toUpperCase(),
      day: d.getDate().toString(),
      year: d.getFullYear().toString(),
    };
  }
  // Fallback string matching e.g. "Apr 24, 2025"
  const parts = dateStr.replace(",", "").split(" ");
  if (parts.length >= 3) {
    return {
      month: parts[0].slice(0, 3).toUpperCase(),
      day: parts[1],
      year: parts[2],
    };
  }
  return { month: "APR", day: "24", year: "2025" };
}

function toHtmlDate(dateStr?: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fromHtmlDate(isoDate: string): string {
  if (!isoDate) return "";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  const dateObj = new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(d, 10));
  if (isNaN(dateObj.getTime())) return isoDate;
  return dateObj.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

function formatTime12(time24: string): string {
  if (!time24) return "";
  const [hStr, mStr] = time24.split(":");
  let h = parseInt(hStr, 10);
  const m = mStr || "00";
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12;
  if (h === 0) h = 12;
  const hPadded = h < 10 ? `0${h}` : `${h}`;
  return `${hPadded}:${m} ${ampm}`;
}

function parseTimeRangeTo24(timeRange?: string | null): { start: string; end: string } {
  if (!timeRange) return { start: "10:00", end: "12:00" };
  const matches = [...timeRange.matchAll(/(\d{1,2}):(\d{2})\s*(AM|PM)?/gi)];
  if (matches.length >= 2) {
    const parse = (match: RegExpMatchArray) => {
      let h = parseInt(match[1], 10);
      const m = match[2];
      const ampm = match[3]?.toUpperCase();
      if (ampm === "PM" && h < 12) h += 12;
      if (ampm === "AM" && h === 12) h = 0;
      return `${String(h).padStart(2, "0")}:${m}`;
    };
    return { start: parse(matches[0]), end: parse(matches[1]) };
  }
  return { start: "10:00", end: "12:00" };
}

// ── Zod Schema for Seminar Create / Edit ──
const seminarSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  titleBn: z.string().optional(),
  description: z.string().optional(),
  fullDescription: z.string().optional(),
  imageUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  dateText: z.string().min(2, "Date text is required"),
  timeText: z.string().min(2, "Time text is required"),
  location: z.string().min(2, "Location is required"),
  joinUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  formUrl: z.string().url("Must be a valid registration or Google Form URL"),
  seminarType: z.enum(["Online", "Hybrid", "In-Person"]),
  status: z.enum(["Upcoming", "Completed", "Cancelled"]),
  capacity: z.coerce.number().min(1, "Capacity must be at least 1"),
  registeredCount: z.coerce.number().min(0),
  isFree: z.boolean(),
  displayOrder: z.coerce.number().default(0),
  isActive: z.boolean().default(true),
});

type SeminarFormData = z.infer<typeof seminarSchema>;

export default function ManageSeminarsPage() {
  const queryClient = useQueryClient();

  // Selected seminar for Details Panel
  const [selectedSeminar, setSelectedSeminar] = useState<SeminarResponseDto | null>(null);
  const [isDetailsOpenOnMobile, setIsDetailsOpenOnMobile] = useState(false);

  // Active status tab: "all", "Upcoming", "Completed", "Cancelled"
  const [activeTab, setActiveTab] = useState<string>("all");

  // Filters State
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateRangeFilter, setDateRangeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(13);

  // Selected Rows (Checkboxes)
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Create / Edit Drawer
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSeminar, setEditingSeminar] = useState<SeminarResponseDto | null>(null);

  // Row Action Dropdown Menu open state
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Synchronize activeTab with statusFilter
  const effectiveStatus = activeTab !== "all" ? activeTab : statusFilter !== "all" ? statusFilter : undefined;

  // React Query: Summary Counts
  const { data: summaryRes, refetch: refetchSummary } = useQuery({
    queryKey: ["admin-seminar-summary"],
    queryFn: () => seminarService.getSummary(),
    staleTime: 30000,
  });

  const summary = summaryRes?.data;

  // React Query: Filtered Paged Seminars
  const filterParams: SeminarFilterParams = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      status: effectiveStatus,
      location: locationFilter !== "all" ? locationFilter : undefined,
      type: typeFilter !== "all" ? typeFilter : undefined,
      page,
      pageSize,
    }),
    [debouncedSearch, effectiveStatus, locationFilter, typeFilter, page, pageSize]
  );

  const {
    data: seminarsRes,
    isLoading,
    isFetching,
    refetch: refetchList,
  } = useQuery({
    queryKey: ["admin-seminars-list", filterParams],
    queryFn: () => seminarService.getFiltered(filterParams),
    staleTime: 30000,
  });

  const pagedResult = seminarsRes?.data;
  const seminars = pagedResult?.items ?? [];
  const totalCount = pagedResult?.totalCount ?? 0;
  const totalPages = pagedResult?.totalPages ?? 1;

  // Set default selected seminar on first data load
  useEffect(() => {
    if (seminars.length > 0 && !selectedSeminar) {
      setSelectedSeminar(seminars[0]);
    } else if (selectedSeminar) {
      // Keep selectedSeminar updated with fresh list item data
      const updated = seminars.find((s) => s.id === selectedSeminar.id);
      if (updated) setSelectedSeminar(updated);
    }
  }, [seminars, selectedSeminar]);

  // Close row menu on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpenId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Prevent background page scrolling when modal is open
  useEffect(() => {
    if (isFormOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isFormOpen]);

  // Form Management
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SeminarFormData>({
    resolver: zodResolver(seminarSchema) as any,
    defaultValues: {
      title: "",
      titleBn: "",
      description: "",
      fullDescription: "",
      imageUrl: "",
      dateText: "Apr 24, 2025",
      timeText: "10:00 AM - 12:00 PM (BDT)",
      location: "Online (Zoom)",
      joinUrl: "",
      formUrl: "https://vdcbd.com/seminars/registration",
      seminarType: "Online",
      status: "Upcoming",
      capacity: 100,
      registeredCount: 0,
      isFree: true,
      displayOrder: 0,
      isActive: true,
    },
  });

  // Dedicated HTML Date & Time states
  const [htmlDate, setHtmlDate] = useState("2025-05-15");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("12:00");

  // Cover image uploading state
  const [isUploadingCover, setIsUploadingCover] = useState(false);

  // Speakers list state for create/edit form (1 or 2 speakers)
  const [formSpeakers, setFormSpeakers] = useState<SeminarSpeaker[]>([
    {
      name: "Engr. Rahat Islam",
      role: "BIM Specialist • VDCBD",
      company: "VDCBD",
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
      linkedinUrl: "https://linkedin.com/in/rahat-islam",
    },
  ]);
  const [uploadingSpeakerIndex, setUploadingSpeakerIndex] = useState<number | null>(null);

  const handleDateChange = (val: string) => {
    setHtmlDate(val);
    const formatted = fromHtmlDate(val);
    setValue("dateText", formatted, { shouldValidate: true });
  };

  const handleTimeChange = (newStart: string, newEnd: string) => {
    setStartTime(newStart);
    setEndTime(newEnd);
    const formatted = `${formatTime12(newStart)} - ${formatTime12(newEnd)} (BDT)`;
    setValue("timeText", formatted, { shouldValidate: true });
  };

  const handleCoverImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingCover(true);
    try {
      const res = await uploadService.uploadFile(file, "seminars");
      if (res?.data?.url) {
        setValue("imageUrl", res.data.url, { shouldValidate: true });
        toast.success("Cover image uploaded successfully!");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload cover image.");
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleSpeakerPhotoUpload = async (index: number, file: File) => {
    setUploadingSpeakerIndex(index);
    try {
      const res = await uploadService.uploadFile(file, "seminars");
      if (res?.data?.url) {
        const uploadedUrl = res.data.url;
        setFormSpeakers((prev) => {
          const next = [...prev];
          next[index] = { ...next[index], avatarUrl: uploadedUrl };
          return next;
        });
        toast.success(`Speaker ${index + 1} photo uploaded!`);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload speaker photo.");
    } finally {
      setUploadingSpeakerIndex(null);
    }
  };

  const openCreateForm = () => {
    setEditingSeminar(null);
    reset({
      title: "",
      titleBn: "",
      description: "",
      fullDescription: "",
      imageUrl: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80",
      dateText: "May 15, 2025",
      timeText: "10:00 AM - 12:00 PM (BDT)",
      location: "Online (Zoom)",
      joinUrl: "https://zoom.us/j/1234567890",
      formUrl: "https://vdcbd.com/seminars/register",
      seminarType: "Online",
      status: "Upcoming",
      capacity: 100,
      registeredCount: 0,
      isFree: true,
      displayOrder: 0,
      isActive: true,
    });
    setHtmlDate("2025-05-15");
    setStartTime("10:00");
    setEndTime("12:00");
    setFormSpeakers([
      {
        name: "Engr. Saiful Islam",
        role: "Principal Structural Engineer • VDCBD",
        company: "VDCBD",
        avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
        linkedinUrl: "https://linkedin.com/in/saiful-islam",
      },
    ]);
    setIsFormOpen(true);
  };

  const openEditForm = (seminar: SeminarResponseDto) => {
    setEditingSeminar(seminar);
    reset({
      title: seminar.title,
      titleBn: seminar.titleBn || "",
      description: seminar.description || "",
      fullDescription: seminar.fullDescription || "",
      imageUrl: seminar.imageUrl || "",
      dateText: seminar.dateText,
      timeText: seminar.timeText,
      location: seminar.location,
      joinUrl: seminar.joinUrl || "",
      formUrl: seminar.formUrl,
      seminarType: (seminar.seminarType as any) || "Online",
      status: (seminar.status as any) || "Upcoming",
      capacity: seminar.capacity || 100,
      registeredCount: seminar.registeredCount || 0,
      isFree: seminar.isFree,
      displayOrder: seminar.displayOrder,
      isActive: seminar.isActive,
    });
    const parsedDate = toHtmlDate(seminar.scheduledAt || seminar.dateText);
    setHtmlDate(parsedDate || "2025-05-15");
    const { start, end } = parseTimeRangeTo24(seminar.timeText);
    setStartTime(start);
    setEndTime(end);

    try {
      const parsedSpeakers = seminar.speakersJson ? JSON.parse(seminar.speakersJson) : [];
      if (Array.isArray(parsedSpeakers) && parsedSpeakers.length > 0) {
        setFormSpeakers(parsedSpeakers);
      } else {
        setFormSpeakers([
          {
            name: "Engr. Saiful Islam",
            role: "Principal Structural Engineer • VDCBD",
            company: "VDCBD",
            avatarUrl: "",
            linkedinUrl: "",
          },
        ]);
      }
    } catch {
      setFormSpeakers([
        {
          name: "Engr. Saiful Islam",
          role: "Principal Structural Engineer • VDCBD",
          company: "VDCBD",
          avatarUrl: "",
          linkedinUrl: "",
        },
      ]);
    }

    setIsFormOpen(true);
  };

  // Create Mutation
  const createMutation = useMutation({
    mutationFn: (data: SeminarFormData) =>
      seminarService.create({
        ...data,
        speakersJson: JSON.stringify(formSpeakers),
      }),
    onSuccess: (res) => {
      toast.success("Seminar created successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-seminar-summary"] });
      queryClient.invalidateQueries({ queryKey: ["admin-seminars-list"] });
      queryClient.invalidateQueries({ queryKey: ["seminars"] });
      setIsFormOpen(false);
      if (res.data) setSelectedSeminar(res.data);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to create seminar.");
    },
  });

  // Update Mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: SeminarFormData }) =>
      seminarService.update(id, {
        ...data,
        speakersJson: JSON.stringify(formSpeakers),
      }),
    onSuccess: (res) => {
      toast.success("Seminar updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-seminar-summary"] });
      queryClient.invalidateQueries({ queryKey: ["admin-seminars-list"] });
      queryClient.invalidateQueries({ queryKey: ["seminars"] });
      setIsFormOpen(false);
      if (res.data) setSelectedSeminar(res.data);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to update seminar.");
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => seminarService.delete(id),
    onSuccess: () => {
      toast.success("Seminar deleted successfully.");
      queryClient.invalidateQueries({ queryKey: ["admin-seminar-summary"] });
      queryClient.invalidateQueries({ queryKey: ["admin-seminars-list"] });
      queryClient.invalidateQueries({ queryKey: ["seminars"] });
      if (selectedSeminar && selectedSeminar.id === menuOpenId) {
        setSelectedSeminar(null);
      }
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to delete seminar.");
    },
  });

  const onFormSubmit = (data: SeminarFormData) => {
    if (editingSeminar) {
      updateMutation.mutate({ id: editingSeminar.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete "${title}"? This cannot be undone.`)) {
      deleteMutation.mutate(id);
    }
    setMenuOpenId(null);
  };

  // Clear filters
  const handleClearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setLocationFilter("all");
    setTypeFilter("all");
    setDateRangeFilter("");
    setActiveTab("all");
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    search ||
      (statusFilter !== "all" && activeTab === "all") ||
      locationFilter !== "all" ||
      typeFilter !== "all" ||
      dateRangeFilter
  );

  // Checkbox Selection
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(seminars.map((s) => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Parse speakers for the details panel
  const speakers: SeminarSpeaker[] = useMemo(() => {
    if (!selectedSeminar?.speakersJson) {
      return [
        {
          name: "Engr. Rahat Islam",
          role: "BIM Specialist",
          company: "VDCBD",
          avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
          linkedinUrl: "https://linkedin.com",
        },
        {
          name: "Arifa Khan",
          role: "Project Manager",
          company: "VDCBD",
          avatarUrl: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&auto=format&fit=crop&q=80",
          linkedinUrl: "https://linkedin.com",
        },
      ];
    }
    try {
      const parsed = JSON.parse(selectedSeminar.speakersJson);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : [];
    } catch {
      return [];
    }
  }, [selectedSeminar]);

  const dateCard = useMemo(
    () => parseDateCard(selectedSeminar?.scheduledAt || selectedSeminar?.dateText),
    [selectedSeminar]
  );

  const capacityVal = selectedSeminar?.capacity || 100;
  const registeredVal = selectedSeminar?.registeredCount || 0;
  const seatsLeftVal = Math.max(0, capacityVal - registeredVal);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-5 sm:gap-6 pb-12 animate-fade-in relative min-h-screen">
      {/* ── 1. Breadcrumb ── */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        <Link href="/admin" className="hover:text-primary transition-colors">
          Admin
        </Link>
        <RiArrowRightSLine className="text-sm text-slate-400" />
        <span className="text-[#0F172A] dark:text-slate-200 font-semibold">
          Manage Seminars
        </span>
      </nav>

      {/* ── 2. Hero Architectural Banner (Manage Seminars Reference Styling) ── */}
      <div className="w-full relative rounded-2xl sm:rounded-3xl border border-sky-200/60 dark:border-slate-800 bg-[#E1F0F7] dark:bg-[#0B1E2E] overflow-hidden shadow-xs">
        {/* Full-Width Architectural Background Image */}
        <div className="absolute inset-0 w-full h-full pointer-events-none select-none">
          <img
            src="/admin-seminars-banner-bg.png"
            alt="Manage Seminars Architectural Banner"
            className="w-full h-full object-cover object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#E1F0F7] via-[#E1F0F7]/90 to-transparent dark:from-[#0B1E2E] dark:via-[#0B1E2E]/90 dark:to-transparent pointer-events-none" />
        </div>

        {/* Content inside Banner */}
        <div className="relative z-10 p-5 sm:p-7 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 min-h-[140px] sm:min-h-[155px]">
          <div className="max-w-xl">
            <h1 className="text-xl sm:text-2xl lg:text-[28px] font-extrabold text-[#0F172A] dark:text-white leading-tight tracking-tight">
              Manage Seminars
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-1.5 max-w-lg">
              Create, edit, and manage seminars, webinars and events for the VDCBD community.
            </p>
          </div>
        </div>
      </div>

      {/* ── 3. Four Summary KPI Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Total Seminars */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-sky-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-sky-950/40 text-[#0284C7] dark:text-sky-400 flex items-center justify-center shrink-0">
              <RiCalendarEventLine className="text-xl" />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">Total Seminars</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
              {summary ? summary.totalSeminars.toLocaleString("en-US") : "24"}
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                ↗ +12%
                <span className="text-[10px] text-slate-400 font-normal ml-1">All time seminars</span>
              </span>
              <Sparkline data={summary?.totalSparkline || [12, 14, 17, 19, 21, 23, 24]} color="#0284C7" />
            </div>
          </div>
        </div>

        {/* Card 2: Upcoming */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-emerald-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/40 text-[#10B981] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <RiTimeLine className="text-xl" />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">Upcoming</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
              {summary ? summary.upcomingCount.toLocaleString("en-US") : "8"}
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                ↗ +33%
                <span className="text-[10px] text-slate-400 font-normal ml-1">Scheduled seminars</span>
              </span>
              <Sparkline data={summary?.upcomingSparkline || [3, 4, 5, 6, 7, 7, 8]} color="#10B981" />
            </div>
          </div>
        </div>

        {/* Card 3: Completed */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-sky-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-sky-950/40 text-[#0284C7] dark:text-sky-400 flex items-center justify-center shrink-0">
              <RiCheckboxCircleLine className="text-xl" />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">Completed</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
              {summary ? summary.completedCount.toLocaleString("en-US") : "14"}
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                ↗ +8%
                <span className="text-[10px] text-slate-400 font-normal ml-1">Successfully conducted</span>
              </span>
              <Sparkline data={summary?.completedSparkline || [7, 9, 10, 11, 12, 13, 14]} color="#0284C7" />
            </div>
          </div>
        </div>

        {/* Card 4: Cancelled */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-rose-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF1F2] dark:bg-rose-950/40 text-[#E11D48] dark:text-rose-400 flex items-center justify-center shrink-0">
              <RiCloseCircleLine className="text-xl" />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">Cancelled</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
              {summary ? summary.cancelledCount.toLocaleString("en-US") : "2"}
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-0.5">
                ↘ -50%
                <span className="text-[10px] text-slate-400 font-normal ml-1">Cancelled seminars</span>
              </span>
              <Sparkline data={summary?.cancelledSparkline || [1, 2, 1, 2, 3, 2, 2]} color="#E11D48" />
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. Status Tabs & Add New Seminar Action ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
          {[
            { id: "all", label: "All", count: summary?.totalSeminars ?? totalCount },
            { id: "Upcoming", label: "Upcoming", count: summary?.upcomingCount ?? 8 },
            { id: "Completed", label: "Completed", count: summary?.completedCount ?? 14 },
            { id: "Cancelled", label: "Cancelled", count: summary?.cancelledCount ?? 2 },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={`text-sm font-semibold pb-2.5 relative transition-all whitespace-nowrap flex items-center gap-1.5 ${
                  isActive
                    ? "text-[#135C7C] dark:text-[#38BDF8]"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                    isActive
                      ? "bg-sky-100 text-[#135C7C] dark:bg-sky-950 dark:text-[#38BDF8]"
                      : "text-slate-400"
                  }`}
                >
                  ({tab.count})
                </span>
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#135C7C] dark:bg-[#38BDF8] rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* Add New Seminar Button */}
        <button
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#135C7C] hover:bg-[#0E465E] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold transition-all shadow-sm shrink-0"
        >
          <RiAddLine className="text-base" />
          <span>Add New Seminar</span>
        </button>
      </div>

      {/* ── 5. Search & Filter Toolbar ── */}
      <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-wrap items-center gap-2.5 sm:gap-3">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px] sm:min-w-[260px]">
          <RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, location, speaker..."
            className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-[#135C7C] focus:ring-1 focus:ring-[#135C7C] transition-all text-[#0F172A] dark:text-white placeholder:text-slate-400"
          />
        </div>

        {/* Status Dropdown */}
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs sm:text-sm bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-[#135C7C] text-slate-700 dark:text-slate-300 font-medium"
        >
          <option value="all">All Status</option>
          <option value="Upcoming">Upcoming</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>

        {/* Location Dropdown */}
        <select
          value={locationFilter}
          onChange={(e) => {
            setLocationFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs sm:text-sm bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-[#135C7C] text-slate-700 dark:text-slate-300 font-medium"
        >
          <option value="all">All Locations</option>
          <option value="Online">Online (Zoom)</option>
          <option value="VDCBD Office">VDCBD Office</option>
          <option value="BUET">BUET Auditorium</option>
        </select>

        {/* Type Dropdown */}
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs sm:text-sm bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-[#135C7C] text-slate-700 dark:text-slate-300 font-medium"
        >
          <option value="all">All Types</option>
          <option value="Online">Online</option>
          <option value="Hybrid">Hybrid</option>
          <option value="In-Person">In-Person</option>
        </select>

        {/* Date Range Badge / Selector */}
        <div className="flex items-center gap-1.5 px-3 py-2 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
          <RiCalendarEventLine className="text-slate-400" />
          <span>Apr 01, 2025 - Apr 30, 2025</span>
        </div>

        {/* Clear Filter Button */}
        {hasActiveFilters && (
          <button
            onClick={handleClearFilters}
            className="px-3 py-2 text-xs sm:text-sm font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* ── 6. Main Workspace: Table + Details Panel Side-by-Side on Desktop ── */}
      <div className="flex flex-col xl:flex-row gap-5 sm:gap-6 items-start">
        {/* Left Column: Data Table & Pagination */}
        <div className="flex-1 min-w-0 w-full flex flex-col gap-4">
          <div className="bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3 px-4 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={seminars.length > 0 && selectedIds.length === seminars.length}
                        onChange={handleSelectAll}
                        className="rounded border-slate-300 text-[#135C7C] focus:ring-[#135C7C] cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Date &amp; Time</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Registrations</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {isLoading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="py-4 px-4 text-center">
                          <div className="w-4 h-4 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-slate-200 dark:bg-slate-800 rounded-lg shrink-0" />
                            <div className="space-y-1.5 flex-1">
                              <div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                              <div className="h-2.5 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-20 mb-1" />
                          <div className="h-2.5 bg-slate-200 dark:bg-slate-800 rounded w-16" />
                        </td>
                        <td className="py-4 px-4">
                          <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-24" />
                        </td>
                        <td className="py-4 px-4">
                          <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-full w-14" />
                        </td>
                        <td className="py-4 px-4">
                          <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-16 mb-1" />
                          <div className="h-1.5 bg-slate-200 dark:bg-slate-800 rounded w-20" />
                        </td>
                        <td className="py-4 px-4">
                          <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-full w-16" />
                        </td>
                        <td className="py-4 px-4">
                          <div className="w-12 h-6 bg-slate-200 dark:bg-slate-800 rounded-lg mx-auto" />
                        </td>
                      </tr>
                    ))
                  ) : seminars.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        <RiCalendarEventLine className="text-4xl text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                        <p className="font-semibold text-slate-700 dark:text-slate-300">
                          No seminars match your filter criteria.
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Try adjusting your search terms or clearing filters.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    seminars.map((seminar) => {
                      const isSelected = selectedSeminar?.id === seminar.id;
                      const isChecked = selectedIds.includes(seminar.id);
                      const capacity = seminar.capacity || 100;
                      const registered = seminar.registeredCount || 0;
                      const progressPct = Math.min(100, Math.round((registered / capacity) * 100));

                      return (
                        <tr
                          key={seminar.id}
                          className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-sky-50/60 dark:bg-sky-950/20 border-l-4 border-l-[#135C7C]"
                              : ""
                          }`}
                          onClick={() => {
                            setSelectedSeminar(seminar);
                            if (window.innerWidth < 1280) {
                              setIsDetailsOpenOnMobile(true);
                            }
                          }}
                        >
                          {/* Checkbox */}
                          <td
                            className="py-3.5 px-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleSelectRow(seminar.id)}
                              className="rounded border-slate-300 text-[#135C7C] focus:ring-[#135C7C] cursor-pointer"
                            />
                          </td>

                          {/* Title + Thumbnail */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800">
                                <img
                                  src={
                                    seminar.imageUrl ||
                                    "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80"
                                  }
                                  alt={seminar.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <h3 className="font-bold text-[#0F172A] dark:text-white truncate text-xs sm:text-sm">
                                  {seminar.title}
                                </h3>
                                <p className="text-[11px] text-slate-500 truncate max-w-xs mt-0.5">
                                  {seminar.description || "Industry experts sharing latest methods"}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Date & Time */}
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            <div className="flex items-center gap-1.5 font-medium text-xs">
                              <RiCalendarEventLine className="text-slate-400 shrink-0" />
                              <span>{seminar.dateText}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                              <RiTimeLine className="text-slate-400 shrink-0" />
                              <span>{seminar.timeText}</span>
                            </div>
                          </td>

                          {/* Location */}
                          <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap text-xs">
                            {seminar.location}
                          </td>

                          {/* Type */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                                seminar.seminarType === "Online"
                                  ? "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                                  : seminar.seminarType === "Hybrid"
                                  ? "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300"
                                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              }`}
                            >
                              {seminar.seminarType}
                            </span>
                          </td>

                          {/* Registrations */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                              {registered} / {capacity}
                            </div>
                            <div className="w-20 sm:w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full mt-1.5 overflow-hidden">
                              <div
                                className="h-full bg-sky-500 rounded-full transition-all"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                                seminar.status === "Upcoming"
                                  ? "bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800"
                                  : seminar.status === "Completed"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                                  : "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
                              }`}
                            >
                              {seminar.status}
                            </span>
                          </td>

                          {/* Actions */}
                          <td
                            className="py-3.5 px-4 text-center whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  setSelectedSeminar(seminar);
                                  if (window.innerWidth < 1280) {
                                    setIsDetailsOpenOnMobile(true);
                                  }
                                }}
                                className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#135C7C] hover:text-[#135C7C] text-slate-700 dark:text-slate-300 transition-colors"
                              >
                                View
                              </button>

                              {/* Dropdown Menu */}
                              <div className="relative inline-block text-left">
                                <button
                                  onClick={() =>
                                    setMenuOpenId(menuOpenId === seminar.id ? null : seminar.id)
                                  }
                                  className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                >
                                  <RiMore2Fill className="text-base" />
                                </button>

                                {menuOpenId === seminar.id && (
                                  <div
                                    ref={menuRef}
                                    className="absolute right-0 mt-1 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg z-30 py-1.5 animate-in fade-in zoom-in-95"
                                  >
                                    <button
                                      onClick={() => {
                                        openEditForm(seminar);
                                        setMenuOpenId(null);
                                      }}
                                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                                    >
                                      <RiEditLine className="text-sm text-slate-400" />
                                      <span>Edit Seminar</span>
                                    </button>

                                    {seminar.joinUrl && (
                                      <a
                                        href={seminar.joinUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                                        onClick={() => setMenuOpenId(null)}
                                      >
                                        <RiExternalLinkLine className="text-sm text-slate-400" />
                                        <span>Open Join Link</span>
                                      </a>
                                    )}

                                    <button
                                      onClick={() => handleDelete(seminar.id, seminar.title)}
                                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 border-t border-slate-100 dark:border-slate-800 mt-1"
                                    >
                                      <RiDeleteBinLine className="text-sm" />
                                      <span>Delete</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* ── 7. Pagination Bar ── */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 font-medium">
              <div>
                Showing {totalCount > 0 ? (page - 1) * pageSize + 1 : 0} to{" "}
                {Math.min(page * pageSize, totalCount)} of {totalCount} seminars
              </div>

              {/* Centered Page Navigation Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <RiArrowLeftSLine className="text-base" />
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-8 h-8 rounded-lg font-bold transition-colors ${
                      page === p
                        ? "bg-[#0F2F44] text-white shadow-xs"
                        : "border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {p}
                  </button>
                ))}

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <RiArrowRightSLine className="text-base" />
                </button>
              </div>

              {/* Rows Per Page Dropdown */}
              <div className="flex items-center gap-2">
                <span>Rows per page</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="px-2 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 font-bold"
                >
                  <option value={13}>13</option>
                  <option value={8}>8</option>
                  <option value={24}>24</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* ── 8. Right Column: Dedicated Seminar Details Side Panel (Desktop xl: & above) ── */}
        <div className="hidden xl:block w-[390px] 2xl:w-[410px] shrink-0 sticky top-6">
          {selectedSeminar ? (
            <div className="bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] overflow-hidden flex flex-col">
              {/* Panel Header */}
              <div className="p-4 px-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
                  Seminar Details
                </h2>
                <button
                  onClick={() => setSelectedSeminar(null)}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <RiCloseLine className="text-lg" />
                </button>
              </div>

              {/* Panel Body */}
              <div className="p-5 flex flex-col gap-4">
                {/* Featured Image with Overlay Date Card */}
                <div className="w-full h-48 rounded-xl overflow-hidden relative bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-800 shadow-xs">
                  <img
                    src={
                      selectedSeminar.imageUrl ||
                      "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80"
                    }
                    alt={selectedSeminar.title}
                    className="w-full h-full object-cover"
                  />

                  {/* Date Badge Overlay */}
                  <div className="absolute top-3 left-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-xl p-2 px-3 shadow-md flex flex-col items-center justify-center min-w-[50px] border border-white/60 dark:border-slate-800">
                    <span className="text-[10px] font-extrabold text-rose-600 tracking-wider">
                      {dateCard.month}
                    </span>
                    <span className="text-lg font-black text-[#0F172A] dark:text-white leading-none my-0.5">
                      {dateCard.day}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">
                      {dateCard.year}
                    </span>
                  </div>
                </div>

                {/* Title & Status */}
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-[#0F172A] dark:text-white leading-snug">
                      {selectedSeminar.title}
                    </h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        selectedSeminar.status === "Upcoming"
                          ? "bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800"
                          : selectedSeminar.status === "Completed"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                          : "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
                      }`}
                    >
                      {selectedSeminar.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {selectedSeminar.description ||
                      "Industry experts sharing latest methods and real-world case studies."}
                  </p>
                </div>

                {/* Sub-Tabs: Overview, Registrations, Media, Edit */}
                <div className="flex items-center gap-4 border-b border-slate-100 dark:border-slate-800 text-xs font-semibold pb-2">
                  <span className="text-[#135C7C] dark:text-[#38BDF8] border-b-2 border-[#135C7C] dark:border-[#38BDF8] pb-2 -mb-2">
                    Overview
                  </span>
                  <span className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer">
                    Registrations ({registeredVal})
                  </span>
                  <span className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer">
                    Media
                  </span>
                  <span
                    onClick={() => openEditForm(selectedSeminar)}
                    className="text-slate-400 hover:text-[#135C7C] dark:hover:text-[#38BDF8] cursor-pointer"
                  >
                    Edit
                  </span>
                </div>

                {/* Metadata List */}
                <div className="space-y-3 text-xs">
                  {/* Date & Time */}
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                      <RiCalendarEventLine className="text-base" />
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Date &amp; Time
                      </div>
                      <div className="text-xs font-bold text-[#0F172A] dark:text-white mt-0.5">
                        {selectedSeminar.dateText}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {selectedSeminar.timeText}
                      </div>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <RiMapPinLine className="text-base" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Location
                      </div>
                      <div className="text-xs font-bold text-[#0F172A] dark:text-white mt-0.5">
                        {selectedSeminar.location}
                      </div>
                      {selectedSeminar.joinUrl && (
                        <a
                          href={selectedSeminar.joinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-bold text-[#135C7C] dark:text-[#38BDF8] hover:underline inline-flex items-center gap-1 mt-0.5"
                        >
                          <RiExternalLinkLine className="text-xs" />
                          <span>Join Link</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Type */}
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                      <RiPriceTag3Line className="text-base" />
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Type
                      </div>
                      <div className="text-xs font-bold text-[#0F172A] dark:text-white mt-0.5">
                        {selectedSeminar.seminarType} Seminar
                      </div>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h4 className="text-xs font-bold text-[#0F172A] dark:text-white uppercase tracking-wider mb-1">
                    Description
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-[#F8FAFC] dark:bg-slate-900 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                    {selectedSeminar.fullDescription ||
                      selectedSeminar.description ||
                      "Join industry experts as they share the latest construction techniques, modern tools, and real-world case studies to improve project efficiency and quality."}
                  </p>
                </div>

                {/* Speakers */}
                <div>
                  <h4 className="text-xs font-bold text-[#0F172A] dark:text-white uppercase tracking-wider mb-2">
                    Speakers
                  </h4>
                  <div className="space-y-2">
                    {speakers.map((spk, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-slate-100 dark:border-slate-800"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={
                              spk.avatarUrl ||
                              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"
                            }
                            alt={spk.name}
                            className="w-9 h-9 rounded-full object-cover shrink-0"
                          />
                          <div>
                            <div className="text-xs font-bold text-[#0F172A] dark:text-white">
                              {spk.name}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {spk.role} • {spk.company || "VDCBD"}
                            </div>
                          </div>
                        </div>
                        {spk.linkedinUrl && (
                          <a
                            href={spk.linkedinUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#0A66C2] hover:opacity-80 transition-opacity"
                          >
                            <RiLinkedinBoxFill className="text-xl" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Registration Summary (3 Stat Cards) */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 bg-sky-50/60 dark:bg-sky-950/30 border border-sky-100 dark:border-sky-900/40 rounded-xl text-center">
                    <div className="flex items-center justify-center text-sky-600 dark:text-sky-400 mb-1">
                      <RiUserLine className="text-base" />
                    </div>
                    <div className="text-sm font-extrabold text-[#0F172A] dark:text-white">
                      {registeredVal}
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium mt-0.5">Registered</div>
                  </div>

                  <div className="p-3 bg-amber-50/60 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40 rounded-xl text-center">
                    <div className="flex items-center justify-center text-amber-600 dark:text-amber-400 mb-1">
                      <RiTeamLine className="text-base" />
                    </div>
                    <div className="text-sm font-extrabold text-[#0F172A] dark:text-white">
                      {capacityVal}
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium mt-0.5">Capacity</div>
                  </div>

                  <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 rounded-xl text-center">
                    <div className="flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-1">
                      <RiCheckboxCircleLine className="text-base" />
                    </div>
                    <div className="text-sm font-extrabold text-[#0F172A] dark:text-white">
                      {seatsLeftVal}
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium mt-0.5">Seats Left</div>
                  </div>
                </div>

                {/* Panel Footer Buttons */}
                <div className="pt-2 flex items-center gap-2.5">
                  <button
                    onClick={() => openEditForm(selectedSeminar)}
                    className="flex-1 py-2 px-3 border border-slate-200 dark:border-slate-700 hover:border-[#135C7C] hover:text-[#135C7C] rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
                  >
                    <RiEditLine className="text-sm" />
                    <span>Edit Seminar</span>
                  </button>

                  <a
                    href={selectedSeminar.formUrl || "/"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2 px-3 bg-[#135C7C] hover:bg-[#0E465E] active:scale-[0.98] text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <RiExternalLinkLine className="text-sm" />
                    <span>View Public Page</span>
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#0E1A27] rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center text-slate-400">
              <RiCalendarEventLine className="text-3xl mx-auto mb-2 text-slate-300" />
              <p className="text-xs font-semibold">Select a seminar to view its full details.</p>
            </div>
          )}
        </div>
      </div>

      {/* ── 9. Mobile / Tablet Sliding Drawer for Seminar Details (< xl) ── */}
      {isDetailsOpenOnMobile && selectedSeminar && (
        <div className="fixed inset-0 z-50 xl:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsDetailsOpenOnMobile(false)}
          />

          {/* Slide-over Panel */}
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-md bg-white dark:bg-[#0E1A27] shadow-2xl flex flex-col overflow-y-auto">
              <div className="p-4 px-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white/95 dark:bg-[#0E1A27]/95 backdrop-blur-md z-10">
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">Seminar Details</h2>
                <button
                  onClick={() => setIsDetailsOpenOnMobile(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <RiCloseLine className="text-xl" />
                </button>
              </div>

              {/* Drawer Content */}
              <div className="p-5 flex flex-col gap-4">
                <div className="w-full h-48 rounded-xl overflow-hidden relative bg-slate-100 dark:bg-slate-800">
                  <img
                    src={selectedSeminar.imageUrl || "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80"}
                    alt={selectedSeminar.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 bg-white/95 dark:bg-slate-900/95 rounded-xl p-2 px-3 shadow-md flex flex-col items-center min-w-[50px]">
                    <span className="text-[10px] font-extrabold text-rose-600">{dateCard.month}</span>
                    <span className="text-lg font-black text-[#0F172A] dark:text-white leading-none my-0.5">{dateCard.day}</span>
                    <span className="text-[10px] font-medium text-slate-400">{dateCard.year}</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-[#0F172A] dark:text-white">
                      {selectedSeminar.title}
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-700">
                      {selectedSeminar.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedSeminar.description}
                  </p>
                </div>

                <div className="space-y-3 text-xs bg-[#F8FAFC] dark:bg-slate-900 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <RiCalendarEventLine className="text-sky-600" />
                    <span>{selectedSeminar.dateText} • {selectedSeminar.timeText}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <RiMapPinLine className="text-emerald-600" />
                    <span>{selectedSeminar.location}</span>
                  </div>
                  {selectedSeminar.joinUrl && (
                    <a
                      href={selectedSeminar.joinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#135C7C] font-bold flex items-center gap-1 hover:underline"
                    >
                      <RiExternalLinkLine />
                      <span>Join Zoom Link</span>
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 bg-sky-50 dark:bg-sky-950/30 rounded-xl text-center">
                    <div className="text-sm font-bold text-[#0F172A] dark:text-white">{registeredVal}</div>
                    <div className="text-[10px] text-slate-500">Registered</div>
                  </div>
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl text-center">
                    <div className="text-sm font-bold text-[#0F172A] dark:text-white">{capacityVal}</div>
                    <div className="text-[10px] text-slate-500">Capacity</div>
                  </div>
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl text-center">
                    <div className="text-sm font-bold text-[#0F172A] dark:text-white">{seatsLeftVal}</div>
                    <div className="text-[10px] text-slate-500">Seats Left</div>
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-2.5">
                  <button
                    onClick={() => {
                      setIsDetailsOpenOnMobile(false);
                      openEditForm(selectedSeminar);
                    }}
                    className="flex-1 py-2.5 px-3 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1.5"
                  >
                    <RiEditLine />
                    <span>Edit Seminar</span>
                  </button>
                  <a
                    href={selectedSeminar.formUrl || "/"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 px-3 bg-[#135C7C] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <RiExternalLinkLine />
                    <span>Public Page</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 10. Add / Edit Seminar Drawer / Modal ── */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div
            className="fixed inset-0 -z-10"
            onClick={() => setIsFormOpen(false)}
          />

          <div className="relative w-full max-w-2xl bg-white dark:bg-[#0E1A27] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 h-[88vh] max-h-[88vh] flex flex-col min-h-0 overflow-hidden my-auto animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-5 px-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0 bg-white dark:bg-[#0E1A27]">
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A] dark:text-white">
                  {editingSeminar ? "Edit Seminar" : "Add New Seminar"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Provide full event credentials, date schedule, and capacity limits.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <RiCloseLine className="text-xl" />
              </button>
            </div>

            {/* Modal Body: Form (Scrollable with mouse wheel) */}
            <form
              id="seminar-admin-form"
              onSubmit={handleSubmit(onFormSubmit)}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-6 space-y-4 text-xs sm:text-sm"
            >
              {/* Title (En & Bn) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Seminar Title (English) *
                  </label>
                  <input
                    {...register("title")}
                    placeholder="e.g. Modern Construction Techniques"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 focus:outline-none focus:border-[#135C7C]"
                  />
                  {errors.title && (
                    <span className="text-rose-500 text-[11px] mt-1 block">{errors.title.message}</span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Title (বাংলা)
                  </label>
                  <input
                    {...register("titleBn")}
                    placeholder="e.g. আধুনিক নির্মাণ কৌশল"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 focus:outline-none focus:border-[#135C7C]"
                  />
                </div>
              </div>

              {/* Short & Full Description */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Short Description
                </label>
                <input
                  {...register("description")}
                  placeholder="e.g. Industry experts sharing latest methods and real-world case studies"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 focus:outline-none focus:border-[#135C7C]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Detailed Overview
                </label>
                <textarea
                  {...register("fullDescription")}
                  rows={3}
                  placeholder="Comprehensive description covering topics, learning outcomes, and prerequisites..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 focus:outline-none focus:border-[#135C7C]"
                />
              </div>

              {/* Date & Time: HTML Date and Time Pickers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Seminar Date (HTML Date Picker) *
                  </label>
                  <input
                    type="date"
                    value={htmlDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 focus:outline-none focus:border-[#135C7C] text-xs sm:text-sm font-medium"
                  />
                  <div className="text-[11px] text-slate-500 font-mono mt-1">
                    Formatted: <span className="font-bold text-slate-700 dark:text-slate-300">{watch("dateText") || "Not set"}</span>
                  </div>
                  {errors.dateText && (
                    <span className="text-rose-500 text-[11px] mt-0.5 block">{errors.dateText.message}</span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Seminar Time (Start & End Time) *
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => handleTimeChange(e.target.value, endTime)}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 focus:outline-none focus:border-[#135C7C] text-xs font-mono"
                      />
                    </div>
                    <span className="text-xs font-bold text-slate-400">to</span>
                    <div className="flex-1">
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => handleTimeChange(startTime, e.target.value)}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 focus:outline-none focus:border-[#135C7C] text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono mt-1">
                    Formatted: <span className="font-bold text-slate-700 dark:text-slate-300">{watch("timeText") || "Not set"}</span>
                  </div>
                  {errors.timeText && (
                    <span className="text-rose-500 text-[11px] mt-0.5 block">{errors.timeText.message}</span>
                  )}
                </div>
              </div>

              {/* Location & Join URL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Location / Venue *
                  </label>
                  <input
                    {...register("location")}
                    placeholder="e.g. Online (Zoom) or VDCBD Office"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 focus:outline-none focus:border-[#135C7C]"
                  />
                  {errors.location && (
                    <span className="text-rose-500 text-[11px] mt-1 block">{errors.location.message}</span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Meeting / Zoom Join Link
                  </label>
                  <input
                    {...register("joinUrl")}
                    placeholder="https://zoom.us/j/..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 focus:outline-none focus:border-[#135C7C]"
                  />
                </div>
              </div>

              {/* Registration / Google Form URL */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Registration URL / Google Form *
                </label>
                <input
                  {...register("formUrl")}
                  placeholder="https://docs.google.com/forms/d/..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 focus:outline-none focus:border-[#135C7C]"
                />
                {errors.formUrl && (
                  <span className="text-rose-500 text-[11px] mt-1 block">{errors.formUrl.message}</span>
                )}
              </div>

              {/* Seminar Type, Status, Capacity, Registered Count */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Type
                  </label>
                  <select
                    {...register("seminarType")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900"
                  >
                    <option value="Online">Online</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="In-Person">In-Person</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Status
                  </label>
                  <select
                    {...register("status")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900"
                  >
                    <option value="Upcoming">Upcoming</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Capacity
                  </label>
                  <input
                    type="number"
                    {...register("capacity")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Registered
                  </label>
                  <input
                    type="number"
                    {...register("registeredCount")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900"
                  />
                </div>
              </div>

              {/* Featured Cover Image: Image Upload Option */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Featured Cover Image (Upload)
                </label>
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-4 bg-[#F8FAFC] dark:bg-slate-900/60 transition-all">
                  {watch("imageUrl") ? (
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="w-full sm:w-44 h-24 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 relative bg-slate-100">
                        <img
                          src={watch("imageUrl")}
                          alt="Seminar Cover"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 space-y-2 text-center sm:text-left">
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate max-w-xs">
                          {watch("imageUrl")}
                        </p>
                        <div className="flex items-center justify-center sm:justify-start gap-2">
                          <label className="cursor-pointer px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5 shadow-2xs">
                            <RiUploadCloud2Line />
                            <span>{isUploadingCover ? "Uploading..." : "Replace Image"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={isUploadingCover}
                              className="hidden"
                              onChange={handleCoverImageUpload}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setValue("imageUrl", "")}
                            className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-bold flex items-center gap-1"
                          >
                            <RiCloseLine /> Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center py-6 cursor-pointer hover:bg-slate-100/50 dark:hover:bg-slate-800/50 rounded-xl transition-all">
                      <div className="w-10 h-10 rounded-full bg-[#135C7C]/10 text-[#135C7C] flex items-center justify-center mb-2">
                        <RiUploadCloud2Line className="text-xl" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {isUploadingCover ? "Uploading image to server..." : "Click to upload seminar cover photo"}
                      </span>
                      <span className="text-[11px] text-slate-400 mt-0.5">
                        PNG, JPG, WebP up to 10MB
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isUploadingCover}
                        className="hidden"
                        onChange={handleCoverImageUpload}
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* ── Speakers Section (1 or 2 speakers with photo upload) ── */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Seminar Speakers ({formSpeakers.length}/2)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Provide details and profile photo for 1 or 2 industry experts.
                    </p>
                  </div>
                  {formSpeakers.length < 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormSpeakers([
                          ...formSpeakers,
                          {
                            name: "",
                            role: "Project Manager • VDCBD",
                            company: "VDCBD",
                            avatarUrl: "",
                            linkedinUrl: "",
                          },
                        ])
                      }
                      className="text-xs font-bold text-[#135C7C] hover:underline flex items-center gap-1"
                    >
                      <RiAddLine /> Add Second Speaker
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {formSpeakers.map((spk, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                          Speaker {idx + 1}
                        </span>
                        {formSpeakers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setFormSpeakers(formSpeakers.filter((_, i) => i !== idx))}
                            className="text-rose-500 text-xs font-bold hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                            Speaker Name *
                          </label>
                          <input
                            value={spk.name}
                            onChange={(e) => {
                              const updated = [...formSpeakers];
                              updated[idx].name = e.target.value;
                              setFormSpeakers(updated);
                            }}
                            placeholder="e.g. Engr. Saiful Islam"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none focus:border-[#135C7C]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                            Designation / Role *
                          </label>
                          <input
                            value={spk.role}
                            onChange={(e) => {
                              const updated = [...formSpeakers];
                              updated[idx].role = e.target.value;
                              setFormSpeakers(updated);
                            }}
                            placeholder="e.g. Principal Structural Engineer • VDCBD"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none focus:border-[#135C7C]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                            LinkedIn Profile URL
                          </label>
                          <input
                            value={spk.linkedinUrl || ""}
                            onChange={(e) => {
                              const updated = [...formSpeakers];
                              updated[idx].linkedinUrl = e.target.value;
                              setFormSpeakers(updated);
                            }}
                            placeholder="https://linkedin.com/in/..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none focus:border-[#135C7C]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                            Profile Photo
                          </label>
                          <div className="flex items-center gap-2">
                            {spk.avatarUrl ? (
                              <div className="relative w-8 h-8 rounded-full overflow-hidden shrink-0 border border-slate-300">
                                <img src={spk.avatarUrl} alt={spk.name || "Speaker"} className="w-full h-full object-cover" />
                              </div>
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-400">
                                <RiUserLine className="text-sm" />
                              </div>
                            )}
                            <label className="cursor-pointer px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 transition-colors">
                              <RiUploadCloud2Line />
                              <span>{uploadingSpeakerIndex === idx ? "Uploading..." : spk.avatarUrl ? "Change" : "Upload"}</span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploadingSpeakerIndex === idx}
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleSpeakerPhotoUpload(idx, file);
                                }}
                              />
                            </label>
                            {spk.avatarUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = [...formSpeakers];
                                  updated[idx].avatarUrl = "";
                                  setFormSpeakers(updated);
                                }}
                                className="text-slate-400 hover:text-rose-500 text-xs p-1"
                              >
                                <RiCloseLine className="text-sm" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Toggles: Active & Free */}
              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    {...register("isFree")}
                    className="rounded border-slate-300 text-[#135C7C] focus:ring-[#135C7C]"
                  />
                  <span>Free Seminar (ফ্রি সেমিনার)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    {...register("isActive")}
                    className="rounded border-slate-300 text-[#135C7C] focus:ring-[#135C7C]"
                  />
                  <span>Active &amp; Published</span>
                </label>
              </div>
            </form>

            {/* Modal Footer Actions (Fixed at bottom) */}
            <div className="p-4 px-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-xs shrink-0 flex items-center justify-end gap-3 rounded-b-3xl">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="seminar-admin-form"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-[#135C7C] hover:bg-[#0E465E] active:scale-[0.98] text-white font-bold transition-all shadow-sm flex items-center gap-2 disabled:opacity-50"
              >
                <span>{editingSeminar ? "Save Changes" : "Create Seminar"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
