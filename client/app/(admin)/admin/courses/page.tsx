"use client";

import { useState, useRef, useMemo, useEffect } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  RiBookOpenLine,
  RiPlayCircleLine,
  RiEyeLine,
  RiGroupLine,
  RiSearchLine,
  RiFilterLine,
  RiAddLine,
  RiEditLine,
  RiDeleteBinLine,
  RiMore2Fill,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiArrowUpSLine,
  RiArrowDownSLine,
  RiCloseLine,
  RiExternalLinkLine,
  RiUploadCloud2Line,
  RiCheckLine,
  RiFileListLine,
  RiFolderLine,
  RiFileTextLine,
  RiFilePdfLine,
  RiFileZipLine,
  RiLinkM,
  RiLayoutGridLine,
  RiListCheck2,
  RiSaveLine,
  RiBold,
  RiItalic,
  RiUnderline,
  RiStrikethrough,
  RiListUnordered,
  RiCodeSSlashLine,
  RiVideoLine,
  RiArrowUpLine,
  RiArrowDownLine,
  RiLoader4Line,
} from "react-icons/ri";

import { courseService } from "@/services/course.service";
import { uploadService } from "@/services/upload.service";
import { getInstructorPhoto } from "@/lib/utils";
import type {
  CourseResponseDto,
  CourseSummaryDto,
  ModuleResponseDto,
  VideoLessonSummaryDto,
  ResourceLinkDto,
} from "@/types";
import VideoLessonModal from "@/components/admin/video-lesson-modal";

// ── Validation Schema for Course Details ──
const courseSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  instructorName: z.string().min(2, "Instructor name is required"),
  price: z.number().min(0, "Price cannot be negative"),
  thumbnailUrl: z.string().optional(),
  isPublished: z.boolean(),
  description: z.string().min(5, "Description must be at least 5 characters"),
});

type CourseFormData = z.infer<typeof courseSchema>;

// ── Helper: Mini SVG Sparkline ──
function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const width = 80;
  const height = 24;
  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 6) - 3;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

// ── Helper: Format seconds to MM:SS ──
function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function AdminCoursesPage() {
  const queryClient = useQueryClient();

  // ── Filters & Pagination State ──
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [instructorFilter, setInstructorFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const pageSize = 9;

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // ── Configurator State ──
  const [selectedCourse, setSelectedCourse] = useState<CourseResponseDto | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [configuratorTab, setConfiguratorTab] = useState<"details" | "curriculum">("details");
  const [isConfiguratorOpenMobile, setIsConfiguratorOpenMobile] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const coverFileInputRef = useRef<HTMLInputElement>(null);

  // ── Curriculum UI State ──
  const [expandedModuleIds, setExpandedModuleIds] = useState<Record<string, boolean>>({});
  const [moduleModalState, setModuleModalState] = useState<{
    isOpen: boolean;
    module?: { id?: string; title: string; description?: string; order: number; isPublished: boolean };
  }>({ isOpen: false });

  const [lessonModalState, setLessonModalState] = useState<{
    isOpen: boolean;
    lesson?: {
      id?: string;
      moduleId: string;
      title: string;
      videoUrl?: string;
      order: number;
      durationInSeconds: number;
      isPublished: boolean;
    };
  }>({ isOpen: false });

  const [resourceModalState, setResourceModalState] = useState<{
    isOpen: boolean;
    resource?: { id?: string; moduleId: string; title: string; url: string; type: string };
  }>({ isOpen: false });

  // 3-dots dropdown menu state
  const [openMenuCourseId, setOpenMenuCourseId] = useState<string | null>(null);

  // ── Form Setup for Tab 1 ──
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CourseFormData>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      title: "",
      instructorName: "",
      price: 0,
      thumbnailUrl: "",
      isPublished: false,
      description: "",
    },
  });

  const formThumbnailUrl = watch("thumbnailUrl");
  const formIsPublished = watch("isPublished");
  const formDescription = watch("description");
  const formInstructorName = watch("instructorName");

  // ── Fetch Summary Counts ──
  const { data: summaryRes } = useQuery({
    queryKey: ["admin-course-summary"],
    queryFn: () => courseService.getSummary(),
  });
  const summary: CourseSummaryDto | undefined = summaryRes?.data ?? undefined;

  // ── Fetch Paged Courses from Database ──
  const {
    data: coursesRes,
    isLoading: isLoadingCourses,
    refetch: refetchCourses,
  } = useQuery({
    queryKey: [
      "admin-courses",
      debouncedSearch,
      statusFilter,
      instructorFilter,
      sortBy,
      page,
      pageSize,
    ],
    queryFn: () =>
      courseService.getAdminCourses({
        search: debouncedSearch,
        status: statusFilter,
        instructor: instructorFilter,
        sortBy,
        pageNumber: page,
        pageSize,
      }),
  });

  const courses = coursesRes?.data?.items ?? [];
  const totalCount = coursesRes?.data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  // Extract unique instructors dynamically for the filter dropdown
  const uniqueInstructors = useMemo(() => {
    const list = new Set<string>();
    courses.forEach((c) => {
      if (c.instructorName?.trim()) {
        list.add(c.instructorName.trim());
      }
    });
    return Array.from(list);
  }, [courses]);

  // Select first course by default on desktop if none selected
  useEffect(() => {
    if (!selectedCourse && !isCreatingNew && courses.length > 0) {
      handleSelectCourse(courses[0]);
    }
  }, [courses, selectedCourse, isCreatingNew]);

  // ── Fetch Modules for Selected Course (Tab 2) ──
  const {
    data: modulesRes,
    isLoading: isLoadingModules,
    refetch: refetchModules,
  } = useQuery({
    queryKey: ["admin-course-modules", selectedCourse?.id],
    queryFn: () =>
      selectedCourse?.id
        ? courseService.getModules(selectedCourse.id)
        : Promise.resolve({ success: true, message: "", data: [] as ModuleResponseDto[] }),
    enabled: !!selectedCourse?.id,
  });

  const modules: ModuleResponseDto[] = modulesRes?.data ?? [];

  // Auto-expand first module when modules load
  useEffect(() => {
    if (modules.length > 0 && Object.keys(expandedModuleIds).length === 0) {
      setExpandedModuleIds({ [modules[0].id]: true });
    }
  }, [modules, expandedModuleIds]);

  // ── Selection Handlers ──
  const handleSelectCourse = (course: CourseResponseDto) => {
    setIsCreatingNew(false);
    setSelectedCourse(course);
    reset({
      title: course.title,
      instructorName: course.instructorName || "",
      price: course.price,
      thumbnailUrl: course.thumbnailUrl || "",
      isPublished: course.isPublished,
      description: course.description || "",
    });
    setIsConfiguratorOpenMobile(true);
  };

  const handleStartCreateCourse = () => {
    setIsCreatingNew(true);
    setSelectedCourse(null);
    setConfiguratorTab("details");
    reset({
      title: "",
      instructorName: "",
      price: 0,
      thumbnailUrl: "",
      isPublished: false,
      description: "",
    });
    setIsConfiguratorOpenMobile(true);
  };

  const handleCloseConfigurator = () => {
    setIsConfiguratorOpenMobile(false);
    setIsCreatingNew(false);
  };

  // ── Course Mutations ──
  const saveCourseMutation = useMutation({
    mutationFn: (data: CourseFormData) => {
      if (isCreatingNew || !selectedCourse) {
        return courseService.create(data);
      }
      return courseService.update(selectedCourse.id, data);
    },
    onSuccess: (res) => {
      toast.success(isCreatingNew ? "Course created successfully!" : "Course updated successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin-course-summary"] });
      if (res?.data) {
        setSelectedCourse(res.data);
        setIsCreatingNew(false);
      }
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to save course.");
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      courseService.update(id, { isPublished }),
    onSuccess: (_, variables) => {
      toast.success(variables.isPublished ? "Course published!" : "Course unpublished to draft.");
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin-course-summary"] });
      if (selectedCourse?.id === variables.id) {
        setSelectedCourse((prev) => (prev ? { ...prev, isPublished: variables.isPublished } : null));
        setValue("isPublished", variables.isPublished);
      }
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to update status.");
    },
  });

  const deleteCourseMutation = useMutation({
    mutationFn: (id: string) => courseService.delete(id),
    onSuccess: () => {
      toast.success("Course deleted successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
      queryClient.invalidateQueries({ queryKey: ["admin-course-summary"] });
      if (selectedCourse?.id === openMenuCourseId) {
        setSelectedCourse(null);
      }
      setOpenMenuCourseId(null);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to delete course.");
    },
  });

  const handleDeleteCourse = (course: CourseResponseDto) => {
    const enrollMsg =
      course.enrollmentCount && course.enrollmentCount > 0
        ? `\nWarning: ${course.enrollmentCount} active student(s) are currently enrolled!`
        : "";
    if (confirm(`Are you sure you want to permanently delete "${course.title}"?${enrollMsg}`)) {
      deleteCourseMutation.mutate(course.id);
    }
  };

  // ── Cover Image Upload Handler ──
  const handleCoverUpload = async (file: File) => {
    setIsUploadingCover(true);
    try {
      const res = await uploadService.uploadFile(file, "courses");
      if (res?.data?.url) {
        setValue("thumbnailUrl", res.data.url, { shouldValidate: true });
        toast.success("Cover image uploaded!");
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to upload image.");
    } finally {
      setIsUploadingCover(false);
    }
  };

  // ── Description Toolbar Helpers ──
  const handleFormatText = (prefix: string, suffix = prefix) => {
    const textarea = document.getElementById("course-description-input") as HTMLTextAreaElement | null;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end) || "text";
    const newText = text.substring(0, start) + prefix + selected + suffix + text.substring(end);
    setValue("description", newText, { shouldValidate: true });
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 50);
  };

  // ── Module Operations ──
  const saveModuleMutation = useMutation({
    mutationFn: (data: { id?: string; title: string; description?: string; order: number; isPublished: boolean }) => {
      if (!selectedCourse) throw new Error("No course selected.");
      if (data.id) {
        return courseService.updateModule(data.id, data);
      }
      return courseService.createModule({ ...data, courseId: selectedCourse.id });
    },
    onSuccess: () => {
      toast.success("Module saved successfully!");
      refetchModules();
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
      setModuleModalState({ isOpen: false });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to save module.");
    },
  });

  const deleteModuleMutation = useMutation({
    mutationFn: (id: string) => courseService.deleteModule(id),
    onSuccess: () => {
      toast.success("Module removed!");
      refetchModules();
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to delete module.");
    },
  });

  const reorderModulesMutation = useMutation({
    mutationFn: (moduleIds: string[]) => {
      if (!selectedCourse) throw new Error("No course selected.");
      return courseService.reorderModules({ courseId: selectedCourse.id, moduleIds });
    },
    onSuccess: () => {
      toast.success("Modules reordered!");
      refetchModules();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to reorder modules.");
    },
  });

  const handleMoveModule = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= modules.length) return;
    const newModules = [...modules];
    const [moved] = newModules.splice(index, 1);
    newModules.splice(targetIndex, 0, moved);
    reorderModulesMutation.mutate(newModules.map((m) => m.id));
  };

  // ── Lesson Operations ──
  const saveLessonMutation = useMutation({
    mutationFn: (data: {
      id?: string;
      moduleId: string;
      title: string;
      videoUrl?: string;
      order: number;
      durationInSeconds: number;
      isPublished: boolean;
    }) => {
      if (data.id) {
        return courseService.updateLesson(data.id, data);
      }
      return courseService.addLesson(data);
    },
    onSuccess: () => {
      toast.success("Lesson saved successfully!");
      refetchModules();
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
      setLessonModalState({ isOpen: false });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to save lesson.");
    },
  });

  const deleteLessonMutation = useMutation({
    mutationFn: (id: string) => courseService.deleteLesson(id),
    onSuccess: () => {
      toast.success("Lesson deleted!");
      refetchModules();
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to delete lesson.");
    },
  });

  const reorderLessonsMutation = useMutation({
    mutationFn: (payload: { moduleId: string; lessonIds: string[] }) =>
      courseService.reorderLessons(payload),
    onSuccess: () => {
      toast.success("Lessons reordered!");
      refetchModules();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to reorder lessons.");
    },
  });

  const handleMoveLesson = (module: ModuleResponseDto, lessonIndex: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? lessonIndex - 1 : lessonIndex + 1;
    if (targetIndex < 0 || targetIndex >= module.videoLessons.length) return;
    const newLessons = [...module.videoLessons];
    const [moved] = newLessons.splice(lessonIndex, 1);
    newLessons.splice(targetIndex, 0, moved);
    reorderLessonsMutation.mutate({
      moduleId: module.id,
      lessonIds: newLessons.map((l) => l.id),
    });
  };

  // ── Resource Operations ──
  const saveResourceMutation = useMutation({
    mutationFn: (data: { id?: string; moduleId: string; title: string; url: string; type: string }) => {
      if (data.id) {
        return courseService.updateResourceLink(data.id, {
          title: data.title,
          url: data.url,
          type: data.type,
        });
      }
      return courseService.addResourceLink(data);
    },
    onSuccess: () => {
      toast.success("Resource saved successfully!");
      refetchModules();
      setResourceModalState({ isOpen: false });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to save resource.");
    },
  });

  const deleteResourceMutation = useMutation({
    mutationFn: (id: string) => courseService.deleteResourceLink(id),
    onSuccess: () => {
      toast.success("Resource removed!");
      refetchModules();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to delete resource.");
    },
  });

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 min-h-screen bg-[#F4F9FC] dark:bg-[#07131E] text-slate-800 dark:text-slate-100">
      {/* ── 1. Top Breadcrumb & Page Header ── */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-400">
          <span>Admin</span>
          <span>›</span>
          <span className="text-[#135C7C] dark:text-[#39C2E3]">Manage Courses</span>
        </div>
      </div>

      {/* ── 2. Hero Architectural Promotional Banner ── */}
      <div className="w-full relative rounded-2xl sm:rounded-3xl border border-sky-200/60 dark:border-slate-800 bg-[#E1F0F7] dark:bg-[#0B1E2E] overflow-hidden shadow-xs">
        <div className="absolute inset-0 w-full h-full pointer-events-none select-none">
          <img
            src="/admin-courses-banner-bg.png"
            alt="VDCBD Courses Banner"
            className="w-full h-full object-cover object-right opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#E1F0F7] via-[#E1F0F7]/90 to-transparent dark:from-[#0B1E2E] dark:via-[#0B1E2E]/90 dark:to-transparent pointer-events-none" />
        </div>

        <div className="relative z-10 p-5 sm:p-7 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 min-h-[140px] sm:min-h-[155px]">
          <div className="max-w-xl">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2538] dark:text-white leading-tight tracking-tight">
              Manage Courses
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-1.5 max-w-lg">
              Create courses, design curriculum modules, assign classes, and link download resources.
            </p>
          </div>
        </div>
      </div>

      {/* ── 3. Four Dynamic Summary KPI Cards (100% Database Driven) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Total Courses */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-sky-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-sky-950/40 text-[#0284C7] dark:text-sky-400 flex items-center justify-center shrink-0">
              <RiBookOpenLine className="text-xl" />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">Total Courses</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
              {summary ? summary.totalCourses.toLocaleString("en-US") : "0"}
            </div>
            <div className="mt-2 text-[11px] text-slate-400 font-normal">
              All courses in catalog
            </div>
          </div>
        </div>

        {/* Card 2: Published */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-emerald-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/40 text-[#10B981] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <RiPlayCircleLine className="text-xl" />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">Published</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
              {summary ? summary.publishedCount.toLocaleString("en-US") : "0"}
            </div>
            <div className="mt-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              Live courses visible to students
            </div>
          </div>
        </div>

        {/* Card 3: Draft */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-amber-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFFBEB] dark:bg-amber-950/40 text-[#D97706] dark:text-amber-400 flex items-center justify-center shrink-0">
              <RiEyeLine className="text-xl" />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">Draft</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
              {summary ? summary.draftCount.toLocaleString("en-US") : "0"}
            </div>
            <div className="mt-2 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
              Unpublished draft courses
            </div>
          </div>
        </div>

        {/* Card 4: Total Enrollments */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-sky-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-sky-950/40 text-[#0284C7] dark:text-sky-400 flex items-center justify-center shrink-0">
              <RiGroupLine className="text-xl" />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">Total Enrollments</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
              {summary ? summary.totalEnrollments.toLocaleString("en-US") : "0"}
            </div>
            <div className="mt-2 text-[11px] text-[#135C7C] dark:text-[#39C2E3] font-medium">
              Active student enrollments
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. Main Two-Column Layout (Course Grid + Configurator) ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Search/Filters + Courses Grid (8 cols on XL) */}
        <div className="xl:col-span-8 space-y-5">
          {/* Search and Filters Toolbar */}
          <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-3 sm:p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses by title, instructor, or category..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:border-[#135C7C] dark:focus:border-[#39C2E3] transition-all"
              />
            </div>

            {/* Filter Dropdowns and Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Status Dropdown */}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300 font-medium focus:outline-none focus:border-[#135C7C] cursor-pointer"
              >
                <option value="all">All Status</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>

              {/* Instructors Dropdown */}
              <select
                value={instructorFilter}
                onChange={(e) => {
                  setInstructorFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300 font-medium focus:outline-none focus:border-[#135C7C] cursor-pointer max-w-[160px] truncate"
              >
                <option value="all">All Instructors</option>
                {uniqueInstructors.map((inst) => (
                  <option key={inst} value={inst}>
                    {inst}
                  </option>
                ))}
              </select>

              {/* Sort By Dropdown */}
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300 font-medium focus:outline-none focus:border-[#135C7C] cursor-pointer"
              >
                <option value="newest">Sort by: Newest</option>
                <option value="oldest">Sort by: Oldest</option>
                <option value="title">Sort by: Title</option>
                <option value="price-asc">Sort by: Price (Low)</option>
                <option value="price-desc">Sort by: Price (High)</option>
              </select>

              {/* View Toggle */}
              <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-xl p-0.5 bg-slate-100/70 dark:bg-slate-800/60">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`p-2 rounded-lg text-sm transition-all ${
                    viewMode === "grid"
                      ? "bg-white dark:bg-[#135C7C] text-[#135C7C] dark:text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                  }`}
                  title="Grid view"
                >
                  <RiLayoutGridLine />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`p-2 rounded-lg text-sm transition-all ${
                    viewMode === "list"
                      ? "bg-white dark:bg-[#135C7C] text-[#135C7C] dark:text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                  }`}
                  title="List view"
                >
                  <RiListCheck2 />
                </button>
              </div>

              {/* Create Course Button */}
              <button
                type="button"
                onClick={handleStartCreateCourse}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#135C7C] hover:bg-[#0f4c64] text-white text-xs font-bold transition-all shadow-xs shrink-0 cursor-pointer"
              >
                <RiAddLine className="text-base" />
                <span>Create Course</span>
              </button>
            </div>
          </div>

          {/* Courses Listing (Grid or List) */}
          {isLoadingCourses ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3 animate-pulse"
                >
                  <div className="w-full aspect-video bg-slate-200 dark:bg-slate-800 rounded-xl" />
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-3/4" />
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-md w-1/2" />
                  <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-md w-1/3 pt-2" />
                </div>
              ))}
            </div>
          ) : courses.length === 0 ? (
            <div className="bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-12 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-950/40 text-[#135C7C] dark:text-[#39C2E3] flex items-center justify-center mx-auto text-2xl">
                <RiBookOpenLine />
              </div>
              <h3 className="text-base font-bold text-slate-800 dark:text-white">No courses found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {search || statusFilter !== "all" || instructorFilter !== "all"
                  ? "No courses match your current search and filter criteria. Try clearing filters."
                  : "Start by creating your first course in the VDCBD Admin portal."}
              </p>
              <button
                type="button"
                onClick={handleStartCreateCourse}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#135C7C] hover:bg-[#0f4c64] text-white text-xs font-semibold transition-all mt-2 cursor-pointer"
              >
                <RiAddLine /> Create First Course
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {courses.map((course) => {
                const isSelected = selectedCourse?.id === course.id && !isCreatingNew;
                return (
                  <div
                    key={course.id}
                    onClick={() => handleSelectCourse(course)}
                    className={`group bg-white dark:bg-[#0E1A27] rounded-2xl border transition-all duration-200 overflow-hidden flex flex-col justify-between cursor-pointer relative ${
                      isSelected
                        ? "border-[#135C7C] dark:border-[#39C2E3] ring-2 ring-[#135C7C]/20 shadow-md"
                        : "border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs hover:shadow-sm"
                    }`}
                  >
                    {/* Top Image & Badge */}
                    <div className="relative aspect-video w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <img
                        src={
                          course.thumbnailUrl ||
                          "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80"
                        }
                        alt={course.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {/* Live / Draft Badge */}
                      <div className="absolute top-2.5 right-2.5">
                        {course.isPublished ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600/90 text-white backdrop-blur-xs shadow-xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                            Live
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800/80 text-white backdrop-blur-xs">
                            Draft
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        {/* Title and 3-dots Menu */}
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1 leading-snug group-hover:text-[#135C7C] dark:group-hover:text-[#39C2E3] transition-colors"
                            title={course.title}
                          >
                            {course.title}
                          </h3>

                          {/* 3-dots menu container */}
                          <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMenuCourseId(openMenuCourseId === course.id ? null : course.id)
                              }
                              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <RiMore2Fill className="text-base" />
                            </button>

                            {openMenuCourseId === course.id && (
                              <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-[#0B1E2E] rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 py-1 z-30 animate-in fade-in zoom-in-95 duration-150">
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleSelectCourse(course);
                                    setConfiguratorTab("details");
                                    setOpenMenuCourseId(null);
                                  }}
                                  className="w-full px-3 py-1.5 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                                >
                                  <RiEditLine className="text-sm text-sky-500" />
                                  Edit Course
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleSelectCourse(course);
                                    setConfiguratorTab("curriculum");
                                    setOpenMenuCourseId(null);
                                  }}
                                  className="w-full px-3 py-1.5 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                                >
                                  <RiFileListLine className="text-sm text-teal-500" />
                                  Curriculum Builder
                                </button>
                                <Link
                                  href={`/courses/${course.id}`}
                                  target="_blank"
                                  className="w-full px-3 py-1.5 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                                  onClick={() => setOpenMenuCourseId(null)}
                                >
                                  <RiExternalLinkLine className="text-sm text-slate-400" />
                                  View Public Page
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => {
                                    togglePublishMutation.mutate({
                                      id: course.id,
                                      isPublished: !course.isPublished,
                                    });
                                    setOpenMenuCourseId(null);
                                  }}
                                  className="w-full px-3 py-1.5 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                                >
                                  <RiCheckLine className="text-sm text-emerald-500" />
                                  {course.isPublished ? "Set to Draft" : "Publish Course"}
                                </button>
                                <div className="border-t border-slate-100 dark:border-slate-800 my-1" />
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleDeleteCourse(course);
                                    setOpenMenuCourseId(null);
                                  }}
                                  className="w-full px-3 py-1.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2"
                                >
                                  <RiDeleteBinLine className="text-sm" />
                                  Delete Course
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Status pill under title */}
                        <div className="mt-1">
                          {course.isPublished ? (
                            <span className="inline-block text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md">
                              Published
                            </span>
                          ) : (
                            <span className="inline-block text-[10px] font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                              Draft
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Instructor and Price */}
                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={getInstructorPhoto(course.instructorName, course.instructorImageUrl)}
                            alt={course.instructorName || "Instructor"}
                            className="w-6 h-6 rounded-full object-cover shrink-0 ring-1 ring-slate-200 dark:ring-slate-700 bg-slate-100 dark:bg-slate-800"
                            onError={(e) => {
                              const target = e.currentTarget as HTMLImageElement;
                              if (!target.src.endsWith("/partners/Male.png")) {
                                target.src = "/partners/Male.png";
                              }
                            }}
                          />
                          <span className="text-xs text-slate-600 dark:text-slate-300 font-medium truncate">
                            {course.instructorName || "Instructor"}
                          </span>
                        </div>
                        <div className="text-sm font-extrabold text-[#135C7C] dark:text-[#39C2E3] shrink-0">
                          ৳{course.price ? course.price.toLocaleString("en-US") : "0"}
                        </div>
                      </div>
                    </div>

                    {/* Footer Metrics Row */}
                    <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                      <span className="flex items-center gap-1">
                        <RiFolderLine className="text-slate-400" />
                        {course.moduleCount ?? 0} Modules
                      </span>
                      <span className="flex items-center gap-1">
                        <RiVideoLine className="text-slate-400" />
                        {course.lessonCount ?? 0} Lessons
                      </span>
                      <span className="flex items-center gap-1">
                        <RiGroupLine className="text-slate-400" />
                        {course.enrollmentCount ?? 0} Enrolled
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* List View */
            <div className="bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
              {courses.map((course) => {
                const isSelected = selectedCourse?.id === course.id && !isCreatingNew;
                return (
                  <div
                    key={course.id}
                    onClick={() => handleSelectCourse(course)}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-sky-50/50 dark:bg-sky-950/20"
                        : "hover:bg-slate-50 dark:hover:bg-slate-900/60"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={
                          course.thumbnailUrl ||
                          "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80"
                        }
                        alt={course.title}
                        className="w-16 h-12 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-slate-800 dark:text-white truncate">
                          {course.title}
                        </h4>
                        <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                          <img
                            src={getInstructorPhoto(course.instructorName, course.instructorImageUrl)}
                            alt=""
                            className="w-5 h-5 rounded-full object-cover shrink-0 ring-1 ring-slate-200 dark:ring-slate-700 bg-slate-100 dark:bg-slate-800"
                            onError={(e) => {
                              const target = e.currentTarget as HTMLImageElement;
                              if (!target.src.endsWith("/partners/Male.png")) {
                                target.src = "/partners/Male.png";
                              }
                            }}
                          />
                          <span>{course.instructorName || "Instructor"}</span>
                          <span>•</span>
                          <span>{course.moduleCount ?? 0} modules</span>
                          <span>•</span>
                          <span>{course.lessonCount ?? 0} lessons</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          course.isPublished
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {course.isPublished ? "Published" : "Draft"}
                      </span>
                      <span className="font-extrabold text-sm text-[#135C7C] dark:text-[#39C2E3]">
                        ৳{course.price ? course.price.toLocaleString("en-US") : "0"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {totalCount > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-slate-500 font-medium">
              <div>
                Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, totalCount)} of{" "}
                {totalCount} courses
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <RiArrowLeftSLine />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                      page === p
                        ? "bg-[#135C7C] text-white shadow-xs"
                        : "border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <RiArrowRightSLine />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Right Column: Course Configurator (4 cols on XL) ── */}
        <div
          className={`xl:col-span-4 bg-white dark:bg-[#0E1A27] rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-5 space-y-5 transition-all ${
            isConfiguratorOpenMobile
              ? "fixed inset-x-2 bottom-2 top-16 z-50 overflow-y-auto xl:static xl:inset-auto xl:z-auto"
              : "hidden xl:block"
          }`}
        >
          {/* Configurator Header */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-extrabold text-base text-slate-900 dark:text-white">
              Course Configurator
            </h2>
            <button
              type="button"
              onClick={handleCloseConfigurator}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RiCloseLine className="text-xl" />
            </button>
          </div>

          {/* Selected Course Mini-Card Preview */}
          {selectedCourse && !isCreatingNew ? (
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80">
              <img
                src={
                  selectedCourse.thumbnailUrl ||
                  "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80"
                }
                alt={selectedCourse.title}
                className="w-16 h-12 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                  {selectedCourse.title}
                </h4>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap text-xs text-slate-500">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <img
                      src={getInstructorPhoto(selectedCourse.instructorName, selectedCourse.instructorImageUrl)}
                      alt=""
                      className="w-4 h-4 rounded-full object-cover shrink-0 ring-1 ring-slate-200 dark:ring-slate-700 bg-slate-100 dark:bg-slate-800"
                      onError={(e) => {
                        const target = e.currentTarget as HTMLImageElement;
                        if (!target.src.endsWith("/partners/Male.png")) {
                          target.src = "/partners/Male.png";
                        }
                      }}
                    />
                    <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                      {selectedCourse.instructorName || "Instructor"}
                    </span>
                  </div>
                  <span>•</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      selectedCourse.isPublished
                        ? "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40"
                        : "text-slate-600 dark:text-slate-400 bg-slate-200 dark:bg-slate-800"
                    }`}
                  >
                    {selectedCourse.isPublished ? "● Published" : "Draft"}
                  </span>
                  <Link
                    href={`/courses/${selectedCourse.id}`}
                    target="_blank"
                    className="text-[11px] font-semibold text-[#135C7C] dark:text-[#39C2E3] hover:underline flex items-center gap-0.5"
                  >
                    <span>View Course</span>
                    <RiExternalLinkLine className="text-xs" />
                  </Link>
                </div>
              </div>
            </div>
          ) : isCreatingNew ? (
            <div className="p-3 rounded-2xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-100 dark:border-sky-900/40 text-xs text-[#135C7C] dark:text-sky-300 font-semibold flex items-center gap-2">
              <RiAddLine className="text-base shrink-0" />
              <span>Creating New Course — Fill details below and save</span>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/40 text-center text-xs text-slate-400">
              Select a course from the grid to configure or click Create Course.
            </div>
          )}

          {/* Configurator Navigation Tabs */}
          <div className="flex items-center border-b border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setConfiguratorTab("details")}
              className={`pb-2.5 px-3 text-xs font-bold transition-all relative cursor-pointer ${
                configuratorTab === "details"
                  ? "text-[#135C7C] dark:text-[#39C2E3]"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              Basic Details
              {configuratorTab === "details" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#135C7C] dark:bg-[#39C2E3] rounded-full" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setConfiguratorTab("curriculum")}
              className={`pb-2.5 px-3 text-xs font-bold transition-all relative cursor-pointer ${
                configuratorTab === "curriculum"
                  ? "text-[#135C7C] dark:text-[#39C2E3]"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
              }`}
            >
              Curriculum Structure
              {configuratorTab === "curriculum" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#135C7C] dark:bg-[#39C2E3] rounded-full" />
              )}
            </button>
          </div>

          {/* ── Tab 1: Basic Details Form ── */}
          {configuratorTab === "details" && (
            <form
              onSubmit={handleSubmit((d: CourseFormData) => saveCourseMutation.mutate(d))}
              className="space-y-4"
            >
              {/* Title */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  {...register("title")}
                  placeholder="e.g. AutoCAD for Civil Engineers"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/60 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-[#135C7C]"
                />
                {errors.title && <p className="text-[11px] text-rose-500">{errors.title.message}</p>}
              </div>

              {/* Instructor Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Instructor Name <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-2.5">
                  <img
                    src={getInstructorPhoto(formInstructorName)}
                    alt=""
                    className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-slate-200 dark:ring-slate-700 bg-slate-100 dark:bg-slate-800 shadow-xs"
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      if (!target.src.endsWith("/partners/Male.png")) {
                        target.src = "/partners/Male.png";
                      }
                    }}
                  />
                  <input
                    type="text"
                    {...register("instructorName")}
                    placeholder="e.g. Engr. Zahidul Islam"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/60 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-[#135C7C]"
                  />
                </div>
                {errors.instructorName && (
                  <p className="text-[11px] text-rose-500">{errors.instructorName.message}</p>
                )}
              </div>

              {/* Price (BDT) */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Price (BDT) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  {...register("price", { valueAsNumber: true })}
                  placeholder="3500"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/60 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-[#135C7C]"
                />
                {errors.price && <p className="text-[11px] text-rose-500">{errors.price.message}</p>}
              </div>

              {/* Cover Photo / Thumbnail */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Cover Photo / Thumbnail
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-20 h-14 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0">
                    {formThumbnailUrl ? (
                      <img
                        src={formThumbnailUrl}
                        alt="Thumbnail"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">
                        <RiFolderLine />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      ref={coverFileInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleCoverUpload(file);
                      }}
                    />
                    <button
                      type="button"
                      disabled={isUploadingCover}
                      onClick={() => coverFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      {isUploadingCover ? (
                        <RiLoader4Line className="animate-spin text-sm" />
                      ) : (
                        <RiUploadCloud2Line className="text-sm" />
                      )}
                      Change Image
                    </button>
                    {formThumbnailUrl && (
                      <button
                        type="button"
                        onClick={() => setValue("thumbnailUrl", "", { shouldValidate: true })}
                        className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                        title="Remove cover"
                      >
                        <RiDeleteBinLine className="text-base" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[10px] text-slate-400">
                  Used in course catalog & OpenGraph link preview. Recommended size: 1280 × 720 (16:9)
                </p>
              </div>

              {/* Publish Immediately Toggle */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Publish immediately</div>
                  <div className="text-[10px] text-slate-400">Make this course visible to students</div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsPublished}
                    onChange={(e) => setValue("isPublished", e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#135C7C]"></div>
                </label>
              </div>

              {/* Description with Markdown Toolbar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Description <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 bg-slate-50 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => handleFormatText("**")}
                      className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-xs"
                      title="Bold"
                    >
                      <RiBold />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText("*")}
                      className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-xs"
                      title="Italic"
                    >
                      <RiItalic />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText("<u>", "</u>")}
                      className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-xs"
                      title="Underline"
                    >
                      <RiUnderline />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText("~~")}
                      className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-xs"
                      title="Strikethrough"
                    >
                      <RiStrikethrough />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText("\n- ")}
                      className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-xs"
                      title="Bullet list"
                    >
                      <RiListUnordered />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFormatText("`")}
                      className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-xs"
                      title="Code inline"
                    >
                      <RiCodeSSlashLine />
                    </button>
                  </div>
                </div>
                <textarea
                  id="course-description-input"
                  rows={4}
                  {...register("description")}
                  placeholder="Learn AutoCAD from basics to advanced level with real-world civil engineering projects..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/60 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-[#135C7C] font-mono leading-relaxed"
                />
                {errors.description && (
                  <p className="text-[11px] text-rose-500">{errors.description.message}</p>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleCloseConfigurator}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveCourseMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#135C7C] hover:bg-[#0f4c64] text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {saveCourseMutation.isPending ? (
                    <RiLoader4Line className="animate-spin text-sm" />
                  ) : (
                    <RiSaveLine className="text-sm" />
                  )}
                  Save Course Details
                </button>
              </div>
            </form>
          )}

          {/* ── Tab 2: Curriculum Structure (Modules & Lessons) ── */}
          {configuratorTab === "curriculum" && (
            <div className="space-y-4">
              {isCreatingNew || !selectedCourse ? (
                <div className="p-6 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-center space-y-2">
                  <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
                    Course Not Saved Yet
                  </div>
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">
                    Please fill and save the Basic Details tab first so the course receives an ID before
                    adding modules and lessons.
                  </p>
                  <button
                    type="button"
                    onClick={() => setConfiguratorTab("details")}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-colors"
                  >
                    Go to Basic Details
                  </button>
                </div>
              ) : (
                <>
                  {/* Curriculum Header Bar */}
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                        Course Curriculum
                      </h3>
                      <p className="text-[10px] text-slate-400">
                        {modules.length} modules • {modules.reduce((sum, m) => sum + m.videoLessons.length, 0)} lessons
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setModuleModalState({
                          isOpen: true,
                          module: {
                            title: "",
                            description: "",
                            order: modules.length + 1,
                            isPublished: true,
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#135C7C] hover:bg-[#0f4c64] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                    >
                      <RiAddLine /> Add Module
                    </button>
                  </div>

                  {/* Module List */}
                  {isLoadingModules ? (
                    <div className="space-y-3">
                      {[1, 2].map((i) => (
                        <div
                          key={i}
                          className="h-20 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse"
                        />
                      ))}
                    </div>
                  ) : modules.length === 0 ? (
                    <div className="p-8 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2 bg-slate-50/50 dark:bg-slate-900/30">
                      <RiFolderLine className="text-3xl text-slate-300 dark:text-slate-600 mx-auto" />
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        No modules created yet
                      </div>
                      <p className="text-[10px] text-slate-400 max-w-xs mx-auto">
                        Add modules such as "Introduction", "2D Drafting", etc. to organize lessons and resources.
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setModuleModalState({
                            isOpen: true,
                            module: {
                              title: "",
                              description: "",
                              order: 1,
                              isPublished: true,
                            },
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#135C7C] text-white text-xs font-semibold hover:bg-[#0f4c64] transition-all cursor-pointer"
                      >
                        <RiAddLine /> Add First Module
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {modules.map((module, mIdx) => {
                        const isExpanded = !!expandedModuleIds[module.id];
                        return (
                          <div
                            key={module.id}
                            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1E2E] overflow-hidden shadow-xs"
                          >
                            {/* Module Accordion Header */}
                            <div className="p-3 sm:p-3.5 flex items-center justify-between gap-2 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-100 dark:border-slate-800">
                              <div
                                className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer select-none"
                                onClick={() =>
                                  setExpandedModuleIds((prev) => ({
                                    ...prev,
                                    [module.id]: !prev[module.id],
                                  }))
                                }
                              >
                                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                  {(mIdx + 1).toString().padStart(2, "0")}
                                </span>
                                <span className="font-bold text-xs text-slate-800 dark:text-white truncate">
                                  {module.title}
                                </span>
                                <span className="text-[10px] font-medium text-slate-400 shrink-0">
                                  ({module.videoLessons.length} lessons, {module.resourceLinks.length} files)
                                </span>
                              </div>

                              {/* Controls: Up, Down, Edit, Delete, Chevron */}
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={mIdx === 0}
                                  onClick={() => handleMoveModule(mIdx, "up")}
                                  className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                                  title="Move Up"
                                >
                                  <RiArrowUpLine className="text-xs" />
                                </button>
                                <button
                                  type="button"
                                  disabled={mIdx === modules.length - 1}
                                  onClick={() => handleMoveModule(mIdx, "down")}
                                  className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                                  title="Move Down"
                                >
                                  <RiArrowDownLine className="text-xs" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setModuleModalState({
                                      isOpen: true,
                                      module: {
                                        id: module.id,
                                        title: module.title,
                                        description: module.description,
                                        order: module.order,
                                        isPublished: module.isPublished,
                                      },
                                    })
                                  }
                                  className="p-1 rounded text-slate-400 hover:text-sky-600 dark:hover:text-sky-400"
                                  title="Edit Module"
                                >
                                  <RiEditLine className="text-xs" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (confirm(`Delete module "${module.title}" and its contents?`)) {
                                      deleteModuleMutation.mutate(module.id);
                                    }
                                  }}
                                  className="p-1 rounded text-slate-400 hover:text-rose-600"
                                  title="Delete Module"
                                >
                                  <RiDeleteBinLine className="text-xs" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedModuleIds((prev) => ({
                                      ...prev,
                                      [module.id]: !prev[module.id],
                                    }))
                                  }
                                  className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white"
                                >
                                  {isExpanded ? (
                                    <RiArrowUpSLine className="text-base" />
                                  ) : (
                                    <RiArrowDownSLine className="text-base" />
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Expanded Content: Lessons and Resources */}
                            {isExpanded && (
                              <div className="p-3 sm:p-4 space-y-4">
                                {/* Lessons List */}
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                    <span className="flex items-center gap-1">
                                      <RiVideoLine className="text-sky-500" /> Lessons
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setLessonModalState({
                                          isOpen: true,
                                          lesson: {
                                            moduleId: module.id,
                                            title: "",
                                            videoUrl: "",
                                            order: module.videoLessons.length + 1,
                                            durationInSeconds: 0,
                                            isPublished: true,
                                          },
                                        })
                                      }
                                      className="text-[#135C7C] dark:text-[#39C2E3] hover:underline flex items-center gap-0.5 text-[11px] cursor-pointer"
                                    >
                                      <RiAddLine /> Add Lesson
                                    </button>
                                  </div>

                                  {module.videoLessons.length === 0 ? (
                                    <p className="text-[10px] text-slate-400 italic pl-2">
                                      No lessons added yet. Click "+ Add Lesson" to add video classes.
                                    </p>
                                  ) : (
                                    <div className="space-y-1.5">
                                      {module.videoLessons.map((lesson, lIdx) => (
                                        <div
                                          key={lesson.id}
                                          className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                                        >
                                          <div className="flex items-center gap-2 min-w-0">
                                            <RiPlayCircleLine className="text-slate-400 shrink-0" />
                                            <span className="font-mono text-[10px] text-slate-400">
                                              {(lIdx + 1).toString().padStart(2, "0")}
                                            </span>
                                            <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                                              {lesson.title}
                                            </span>
                                            {lesson.durationInSeconds > 0 && (
                                              <span className="text-[10px] text-slate-400 shrink-0 font-mono">
                                                {formatDuration(lesson.durationInSeconds)}
                                              </span>
                                            )}
                                          </div>

                                          <div className="flex items-center gap-0.5 shrink-0">
                                            <button
                                              type="button"
                                              disabled={lIdx === 0}
                                              onClick={() => handleMoveLesson(module, lIdx, "up")}
                                              className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30"
                                              title="Move Up"
                                            >
                                              <RiArrowUpLine className="text-[10px]" />
                                            </button>
                                            <button
                                              type="button"
                                              disabled={lIdx === module.videoLessons.length - 1}
                                              onClick={() => handleMoveLesson(module, lIdx, "down")}
                                              className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30"
                                              title="Move Down"
                                            >
                                              <RiArrowDownLine className="text-[10px]" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setLessonModalState({
                                                  isOpen: true,
                                                  lesson: {
                                                    id: lesson.id,
                                                    moduleId: module.id,
                                                    title: lesson.title,
                                                    videoUrl: lesson.videoUrl,
                                                    order: lesson.order,
                                                    durationInSeconds: lesson.durationInSeconds,
                                                    isPublished: lesson.isPublished,
                                                  },
                                                })
                                              }
                                              className="p-1 rounded text-slate-400 hover:text-sky-600"
                                              title="Edit Lesson"
                                            >
                                              <RiEditLine className="text-xs" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (confirm(`Delete lesson "${lesson.title}"?`)) {
                                                  deleteLessonMutation.mutate(lesson.id);
                                                }
                                              }}
                                              className="p-1 rounded text-slate-400 hover:text-rose-600"
                                              title="Delete Lesson"
                                            >
                                              <RiDeleteBinLine className="text-xs" />
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {/* Resources Section */}
                                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                    <span className="flex items-center gap-1">
                                      <RiFileTextLine className="text-emerald-500" /> Download Resources & Links
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setResourceModalState({
                                          isOpen: true,
                                          resource: {
                                            moduleId: module.id,
                                            title: "",
                                            url: "",
                                            type: "PDF",
                                          },
                                        })
                                      }
                                      className="text-[#135C7C] dark:text-[#39C2E3] hover:underline flex items-center gap-0.5 text-[11px] cursor-pointer"
                                    >
                                      <RiAddLine /> Add Resource
                                    </button>
                                  </div>

                                  {module.resourceLinks.length === 0 ? (
                                    <p className="text-[10px] text-slate-400 italic pl-2">
                                      No downloadable resources attached. Click "+ Add Resource" to attach files.
                                    </p>
                                  ) : (
                                    <div className="space-y-1.5">
                                      {module.resourceLinks.map((res) => (
                                        <div
                                          key={res.id}
                                          className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                                        >
                                          <div className="flex items-center gap-2 min-w-0">
                                            {res.type?.toLowerCase().includes("pdf") ? (
                                              <RiFilePdfLine className="text-rose-500 shrink-0" />
                                            ) : res.type?.toLowerCase().includes("zip") ? (
                                              <RiFileZipLine className="text-amber-500 shrink-0" />
                                            ) : (
                                              <RiLinkM className="text-sky-500 shrink-0" />
                                            )}
                                            <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                                              {res.title}
                                            </span>
                                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase shrink-0 font-mono">
                                              {res.type || "Link"}
                                            </span>
                                          </div>

                                          <div className="flex items-center gap-1 shrink-0">
                                            <a
                                              href={res.url}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="p-1 rounded text-slate-400 hover:text-sky-600"
                                              title="Open Link"
                                            >
                                              <RiExternalLinkLine className="text-xs" />
                                            </a>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setResourceModalState({
                                                  isOpen: true,
                                                  resource: {
                                                    id: res.id,
                                                    moduleId: module.id,
                                                    title: res.title,
                                                    url: res.url,
                                                    type: res.type,
                                                  },
                                                })
                                              }
                                              className="p-1 rounded text-slate-400 hover:text-sky-600"
                                              title="Edit Resource"
                                            >
                                              <RiEditLine className="text-xs" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (confirm(`Remove resource "${res.title}"?`)) {
                                                  deleteResourceMutation.mutate(res.id);
                                                }
                                              }}
                                              className="p-1 rounded text-slate-400 hover:text-rose-600"
                                              title="Delete Resource"
                                            >
                                              <RiDeleteBinLine className="text-xs" />
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Add / Edit Module Modal ── */}
      {moduleModalState.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0E1A27] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                {moduleModalState.module?.id ? "Edit Module" : "Add Curriculum Module"}
              </h3>
              <button
                type="button"
                onClick={() => setModuleModalState({ isOpen: false })}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <RiCloseLine className="text-lg" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const title = (form.elements.namedItem("moduleTitle") as HTMLInputElement).value;
                const description = (form.elements.namedItem("moduleDescription") as HTMLTextAreaElement).value;
                const order = parseInt((form.elements.namedItem("moduleOrder") as HTMLInputElement).value, 10) || 1;
                const isPublished = (form.elements.namedItem("modulePublished") as HTMLInputElement).checked;

                if (!title.trim()) {
                  toast.error("Module title is required.");
                  return;
                }

                saveModuleMutation.mutate({
                  id: moduleModalState.module?.id,
                  title: title.trim(),
                  description: description.trim(),
                  order,
                  isPublished,
                });
              }}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Module Title <span className="text-rose-500">*</span>
                </label>
                <input
                  name="moduleTitle"
                  defaultValue={moduleModalState.module?.title || ""}
                  placeholder="e.g. Module 01 — Introduction to AutoCAD"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-[#135C7C]"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Description (Optional)
                </label>
                <textarea
                  name="moduleDescription"
                  rows={2}
                  defaultValue={moduleModalState.module?.description || ""}
                  placeholder="Brief overview of concepts covered in this module..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-[#135C7C]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">Order</label>
                  <input
                    name="moduleOrder"
                    type="number"
                    defaultValue={moduleModalState.module?.order || 1}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-[#135C7C]"
                  />
                </div>

                <div className="pt-5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      name="modulePublished"
                      type="checkbox"
                      defaultChecked={moduleModalState.module?.isPublished ?? true}
                      className="w-4 h-4 rounded text-[#135C7C] focus:ring-[#135C7C]"
                    />
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Published
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModuleModalState({ isOpen: false })}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveModuleMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#135C7C] hover:bg-[#0f4c64] text-white text-xs font-bold transition-all disabled:opacity-50"
                >
                  {saveModuleMutation.isPending && <RiLoader4Line className="animate-spin text-sm" />}
                  Save Module
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Add / Edit Lesson Modal (Reusing VideoLessonModal) ── */}
      {lessonModalState.isOpen && lessonModalState.lesson && (
        <VideoLessonModal
          lesson={lessonModalState.lesson}
          onClose={() => setLessonModalState({ isOpen: false })}
          onSave={(lessonData) => saveLessonMutation.mutate(lessonData)}
          isSaving={saveLessonMutation.isPending}
        />
      )}

      {/* ── Add / Edit Resource Link Modal ── */}
      {resourceModalState.isOpen && resourceModalState.resource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#0E1A27] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                {resourceModalState.resource.id ? "Edit Resource" : "Add Resource Link"}
              </h3>
              <button
                type="button"
                onClick={() => setResourceModalState({ isOpen: false })}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <RiCloseLine className="text-lg" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const title = (form.elements.namedItem("resTitle") as HTMLInputElement).value;
                const url = (form.elements.namedItem("resUrl") as HTMLInputElement).value;
                const type = (form.elements.namedItem("resType") as HTMLSelectElement).value;

                if (!title.trim() || !url.trim()) {
                  toast.error("Resource title and URL are required.");
                  return;
                }

                saveResourceMutation.mutate({
                  id: resourceModalState.resource?.id,
                  moduleId: resourceModalState.resource!.moduleId,
                  title: title.trim(),
                  url: url.trim(),
                  type,
                });
              }}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Resource Title <span className="text-rose-500">*</span>
                </label>
                <input
                  name="resTitle"
                  defaultValue={resourceModalState.resource.title}
                  placeholder="e.g. AutoCAD Shortcut Guide.pdf"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-[#135C7C]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Resource Type
                  </label>
                  <select
                    name="resType"
                    defaultValue={resourceModalState.resource.type || "PDF"}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-[#135C7C]"
                  >
                    <option value="PDF">PDF</option>
                    <option value="ZIP">ZIP File</option>
                    <option value="DOCX">DOCX</option>
                    <option value="Sheet">Spreadsheet</option>
                    <option value="Link">External Link</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Download URL or Link <span className="text-rose-500">*</span>
                </label>
                <input
                  name="resUrl"
                  defaultValue={resourceModalState.resource.url}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-[#135C7C]"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setResourceModalState({ isOpen: false })}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveResourceMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#135C7C] hover:bg-[#0f4c64] text-white text-xs font-bold transition-all disabled:opacity-50"
                >
                  {saveResourceMutation.isPending && (
                    <RiLoader4Line className="animate-spin text-sm" />
                  )}
                  Save Resource
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
