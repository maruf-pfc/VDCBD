"use client";

import { useState, useId, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  RiUserLine,
  RiGroupLine,
  RiGraduationCapLine,
  RiShieldUserLine,
  RiUserStarLine,
  RiSearchLine,
  RiDownloadLine,
  RiAddLine,
  RiCalendarLine,
  RiCloseLine,
  RiMoreFill,
  RiEditLine,
  RiKeyLine,
  RiForbidLine,
  RiDeleteBinLine,
  RiFileCopyLine,
  RiCheckLine,
  RiArrowRightSLine,
  RiArrowLeftSLine,
  RiUpload2Line,
  RiBookOpenLine,
  RiTimeLine,
  RiBankCardLine,
  RiAwardLine,
  RiRefreshLine,
  RiCheckboxCircleLine,
  RiErrorWarningLine,
} from "react-icons/ri";
import {
  userService,
  type UserDetailDto,
  type UserFilterParams,
  type CreateUserDto,
  type UpdateUserDto,
} from "@/services/user.service";
import { courseService } from "@/services/course.service";
import type { CourseResponseDto } from "@/types";

export default function AdminUsersPage() {
  const queryClient = useQueryClient();

  // Search & Filter state
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [sortBy, setSortBy] = useState("newest");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Selection & Details panel
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"Profile" | "Activity" | "Enrollments" | "Settings">("Profile");

  // Modals
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [showChangeRoleModal, setShowChangeRoleModal] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [showDateFilterModal, setShowDateFilterModal] = useState(false);
  const [showManualEnrollModal, setShowManualEnrollModal] = useState(false);
  const [actionMenuUserId, setActionMenuUserId] = useState<string | null>(null);
  const [targetUser, setTargetUser] = useState<UserDetailDto | null>(null);

  // Hidden photo upload input ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPageNumber(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Query Params
  const filterParams: UserFilterParams = {
    search: debouncedSearch || undefined,
    role: roleFilter !== "All Roles" ? roleFilter : undefined,
    status: statusFilter !== "All Status" ? statusFilter : undefined,
    sortBy,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    pageNumber,
    pageSize,
  };

  // Queries
  const { data: summaryRes, isLoading: loadingSummary } = useQuery({
    queryKey: ["admin-users-summary"],
    queryFn: () => userService.getSummary(),
  });

  const {
    data: pagedRes,
    isLoading: loadingUsers,
    isError: usersError,
    refetch: refetchUsers,
  } = useQuery({
    queryKey: ["admin-users-list", filterParams],
    queryFn: () => userService.getPaged(filterParams),
  });

  const { data: userDetailsRes, isLoading: loadingDetails } = useQuery({
    queryKey: ["admin-user-details", selectedUserId],
    queryFn: () => (selectedUserId ? userService.getById(selectedUserId) : null),
    enabled: !!selectedUserId,
  });

  const { data: coursesRes } = useQuery({
    queryKey: ["admin-courses-lookup"],
    queryFn: () => courseService.getAll(true),
  });

  const summary = summaryRes?.data;
  const pagedUsers = pagedRes?.data;
  const users = pagedUsers?.items ?? [];
  const selectedUser = userDetailsRes?.data ?? users.find((u) => u.id === selectedUserId) ?? null;
  const courses: CourseResponseDto[] = coursesRes?.data ?? [];

  // Default select first user on wide screens if none selected
  useEffect(() => {
    if (!selectedUserId && users.length > 0) {
      setSelectedUserId(users[0].id);
    }
  }, [users, selectedUserId]);

  // Mutations
  const createUserMutation = useMutation({
    mutationFn: (data: CreateUserDto) => userService.create(data),
    onSuccess: (res) => {
      toast.success(res.message || "User created successfully!");
      setShowAddUserModal(false);
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-users-summary"] });
      if (res.data) setSelectedUserId(res.data.id);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to create user");
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserDto }) =>
      userService.update(id, data),
    onSuccess: (res) => {
      toast.success("User updated successfully!");
      setShowEditUserModal(false);
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-details", selectedUserId] });
      queryClient.invalidateQueries({ queryKey: ["admin-users-summary"] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to update user");
    },
  });

  const changeRoleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      userService.updateRole(id, role),
    onSuccess: () => {
      toast.success("Role updated successfully!");
      setShowChangeRoleModal(false);
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-details", selectedUserId] });
      queryClient.invalidateQueries({ queryKey: ["admin-users-summary"] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to change role");
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      userService.toggleStatus(id, isActive),
    onSuccess: (res) => {
      toast.success(res.message || "User status updated");
      setShowDeactivateModal(false);
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-details", selectedUserId] });
      queryClient.invalidateQueries({ queryKey: ["admin-users-summary"] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to update status");
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: ({ id, pass }: { id: string; pass: string }) =>
      userService.adminResetPassword(id, pass),
    onSuccess: (res) => {
      toast.success(res.message || "Password reset successfully!");
      setShowResetPasswordModal(false);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to reset password");
    },
  });

  const uploadPhotoMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      userService.adminUploadProfilePicture(id, file),
    onSuccess: () => {
      toast.success("Profile photo updated!");
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-details", selectedUserId] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to upload photo");
    },
  });

  const deletePhotoMutation = useMutation({
    mutationFn: (id: string) => userService.adminDeleteProfilePicture(id),
    onSuccess: () => {
      toast.success("Profile photo removed.");
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-details", selectedUserId] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to remove photo");
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => userService.delete(id),
    onSuccess: () => {
      toast.success("User account deleted successfully.");
      setShowDeleteModal(false);
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-users-summary"] });
      setSelectedUserId(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to delete user");
    },
  });

  const bulkStatusMutation = useMutation({
    mutationFn: ({ ids, isActive }: { ids: string[]; isActive: boolean }) =>
      userService.bulkUpdateStatus(ids, isActive),
    onSuccess: () => {
      toast.success("Bulk status update completed.");
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-details", selectedUserId] });
      queryClient.invalidateQueries({ queryKey: ["admin-users-summary"] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed bulk update");
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => userService.bulkDelete(ids),
    onSuccess: () => {
      toast.success("Selected users deleted successfully.");
      setSelectedIds([]);
      setShowBulkDeleteModal(false);
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-users-summary"] });
      setSelectedUserId(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed bulk delete");
    },
  });

  const enrollMutation = useMutation({
    mutationFn: ({ userId, courseId }: { userId: string; courseId: string }) =>
      userService.enroll(userId, courseId),
    onSuccess: () => {
      toast.success("Course assigned successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-details", selectedUserId] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to enroll user");
    },
  });

  const unenrollMutation = useMutation({
    mutationFn: ({ userId, courseId }: { userId: string; courseId: string }) =>
      userService.unenroll(userId, courseId),
    onSuccess: () => {
      toast.success("User unenrolled successfully.");
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-details", selectedUserId] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || "Failed to unenroll user");
    },
  });

  // Export CSV handler
  const handleExport = async () => {
    try {
      toast.info("Generating users CSV export...");
      await userService.exportCsv(filterParams);
      toast.success("CSV export downloaded successfully!");
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || "Failed to export users");
    }
  };

  // Clear filters
  const handleClearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setRoleFilter("All Roles");
    setStatusFilter("All Status");
    setSortBy("newest");
    setStartDate("");
    setEndDate("");
    setPageNumber(1);
    toast.info("Filters reset to default.");
  };

  // Bulk selection toggles
  const allCurrentPageSelected =
    users.length > 0 && users.every((u) => selectedIds.includes(u.id));

  const toggleSelectAll = () => {
    if (allCurrentPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !users.some((u) => u.id === id)));
    } else {
      const pageIds = users.map((u) => u.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectUser = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Helper: Initials and colors
  const getInitials = (name?: string) => {
    if (!name) return "U";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const getInitialsStyle = (name: string) => {
    const styles = [
      "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800",
      "bg-rose-100 text-rose-900 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800",
      "bg-sky-100 text-sky-900 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800",
      "bg-indigo-100 text-indigo-900 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800",
      "bg-emerald-100 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800",
      "bg-purple-100 text-purple-900 border-purple-200 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800",
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return styles[Math.abs(hash) % styles.length];
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return { date: "—", time: "" };
    try {
      const d = new Date(dateStr);
      const date = d.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      });
      const time = d.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      return { date, time };
    } catch {
      return { date: dateStr, time: "" };
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("User ID copied to clipboard!");
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 min-h-screen bg-[#F4F9FC] dark:bg-[#07131E] text-slate-800 dark:text-slate-100">
      {/* ── 1. Top Breadcrumb & Page Header ── */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-400">
          <Link href="/admin" className="hover:text-primary transition-colors">
            Admin
          </Link>
          <span>›</span>
          <span className="text-[#135C7C] dark:text-[#39C2E3]">Manage Users</span>
        </div>
      </div>

      {/* ── 2. Hero Architectural Promotional Banner (Full Width) ── */}
      <div className="w-full relative rounded-2xl sm:rounded-3xl border border-sky-200/60 dark:border-slate-800 bg-[#E1F0F7] dark:bg-[#0B1E2E] overflow-hidden shadow-xs">
        <div className="absolute inset-0 w-full h-full pointer-events-none select-none">
          <img
            src="/admin-users-banner-bg.png"
            alt="Manage Users Banner"
            className="w-full h-full object-cover object-right opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#E1F0F7] via-[#E1F0F7]/90 to-transparent dark:from-[#0B1E2E] dark:via-[#0B1E2E]/90 dark:to-transparent pointer-events-none" />
        </div>

        <div className="relative z-10 p-5 sm:p-7 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 min-h-[140px] sm:min-h-[155px]">
          <div className="max-w-xl">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#0E7490] dark:text-[#38BDF8] mb-1.5 block">
              People • Learning • Tomorrow
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2538] dark:text-white leading-tight tracking-tight">
              Manage Users
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-1.5 max-w-lg">
              View, manage and control user accounts, roles and access for the VDCBD platform.
            </p>
          </div>

          <div className="hidden md:flex flex-col items-end justify-center text-right pr-6 pointer-events-none select-none">
            <span className="text-xs sm:text-sm font-bold text-[#135C7C] dark:text-[#39C2E3] tracking-wide">
              People
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#135C7C] dark:text-[#39C2E3] tracking-wide">
              Learning
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#0B2538] dark:text-slate-200 tracking-wide">
              Building a
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-[#0B2538] dark:text-white tracking-wide">
              Better Tomorrow
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. User Statistics — Dynamic Server Aggregation Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Users */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-border bg-white dark:bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Users</p>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0C2237] dark:text-white mt-1">
                {loadingSummary ? "—" : (summary?.totalUsers ?? users.length).toLocaleString()}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-[#0284c7] flex items-center justify-center border border-sky-100 dark:border-sky-900/40">
              <RiGroupLine className="text-xl" />
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-100 dark:border-border/60">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                ↗ {summary?.growthRateMonth ? `+${summary.growthRateMonth}%` : "+12%"}
              </span>
              <span className="text-[11px] text-slate-400">All registered users</span>
            </div>
            {/* Sparkline Curve */}
            <svg className="w-16 h-5 stroke-emerald-500 fill-none" viewBox="0 0 60 20">
              <path
                d="M 2 16 Q 15 18, 25 10 T 45 12 T 58 3"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Card 2: Students */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-border bg-white dark:bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Students</p>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0C2237] dark:text-white mt-1">
                {loadingSummary
                  ? "—"
                  : (summary?.studentCount ?? users.filter((u) => u.role === "Student").length).toLocaleString()}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center border border-emerald-100 dark:border-emerald-900/40">
              <RiGraduationCapLine className="text-xl" />
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-100 dark:border-border/60">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">↗ +15%</span>
              <span className="text-[11px] text-slate-400">Learners on the platform</span>
            </div>
            <svg className="w-16 h-5 stroke-emerald-500 fill-none" viewBox="0 0 60 20">
              <path
                d="M 2 17 Q 18 16, 28 8 T 46 11 T 58 2"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Card 3: Instructors */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-border bg-white dark:bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Instructors</p>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0C2237] dark:text-white mt-1">
                {loadingSummary
                  ? "—"
                  : (summary?.instructorCount ?? users.filter((u) => u.role === "Instructor").length).toLocaleString()}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center border border-amber-100 dark:border-amber-900/40">
              <RiUserStarLine className="text-xl" />
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-100 dark:border-border/60">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400">↗ +6%</span>
              <span className="text-[11px] text-slate-400">Course instructors</span>
            </div>
            <svg className="w-16 h-5 stroke-amber-500 fill-none" viewBox="0 0 60 20">
              <path
                d="M 2 16 Q 16 18, 26 12 T 42 14 T 58 6"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Card 4: Admins */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-border bg-white dark:bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Admins</p>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0C2237] dark:text-white mt-1">
                {loadingSummary
                  ? "—"
                  : (summary?.adminCount ?? users.filter((u) => u.role === "Admin").length).toLocaleString()}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 flex items-center justify-center border border-purple-100 dark:border-purple-900/40">
              <RiShieldUserLine className="text-xl" />
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-100 dark:border-border/60">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">— 0%</span>
              <span className="text-[11px] text-slate-400">Platform administrators</span>
            </div>
            <svg className="w-16 h-5 stroke-purple-400 fill-none" viewBox="0 0 60 20">
              <line x1="2" y1="12" x2="58" y2="12" strokeWidth="2" strokeDasharray="3 3" />
            </svg>
          </div>
        </div>
      </div>

      {/* ── 3. Search and Filter Toolbar ── */}
      <div className="bg-white dark:bg-card border border-slate-200/80 dark:border-border rounded-2xl p-4 shadow-xs space-y-3">
        {/* Top toolbar row: Search input + Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, phone..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-border bg-slate-50/50 dark:bg-muted/20 text-xs sm:text-sm text-foreground placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <RiCloseLine />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card hover:bg-slate-50 dark:hover:bg-muted text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-2xs"
            >
              <RiDownloadLine className="text-base" />
              <span>Export</span>
            </button>
            <button
              onClick={() => setShowAddUserModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#135C7C] hover:bg-[#0f4a64] text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-xs"
            >
              <RiAddLine className="text-base" />
              <span>Add User</span>
            </button>
          </div>
        </div>

        {/* Bottom filter row: Dropdowns + Date picker + Clear */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPageNumber(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer shadow-2xs"
          >
            <option value="All Roles">All Roles</option>
            <option value="Student">Student</option>
            <option value="Instructor">Instructor</option>
            <option value="Admin">Admin</option>
            <option value="User">User</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPageNumber(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer shadow-2xs"
          >
            <option value="All Status">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          {/* Sort Filter */}
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPageNumber(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer shadow-2xs"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name_asc">Name A–Z</option>
            <option value="name_desc">Name Z–A</option>
          </select>

          {/* Date Range Button */}
          <button
            onClick={() => setShowDateFilterModal(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer shadow-2xs ${
              startDate || endDate
                ? "border-primary bg-primary/10 text-primary"
                : "border-slate-200 dark:border-border bg-white dark:bg-card text-slate-700 dark:text-slate-200 hover:bg-slate-50"
            }`}
          >
            <RiCalendarLine className="text-sm" />
            <span>
              {startDate || endDate
                ? `${startDate || "Start"} to ${endDate || "End"}`
                : "Select date range"}
            </span>
          </button>

          {/* Clear Filters Button */}
          {(search ||
            roleFilter !== "All Roles" ||
            statusFilter !== "All Status" ||
            sortBy !== "newest" ||
            startDate ||
            endDate) && (
            <button
              onClick={handleClearFilters}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-border text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 transition-all cursor-pointer"
            >
              Clear
            </button>
          )}

          {/* Refresh button */}
          <button
            onClick={() => {
              refetchUsers();
              toast.info("Refreshed user records.");
            }}
            title="Refresh user data"
            className="p-2 ml-auto rounded-xl border border-slate-200 dark:border-border text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
          >
            <RiRefreshLine className="text-base" />
          </button>
        </div>

        {/* Bulk Action Bar (Visible when checkboxes selected) */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200 animate-fadeIn">
            <span className="text-xs font-bold">
              {selectedIds.length} user{selectedIds.length > 1 ? "s" : ""} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => bulkStatusMutation.mutate({ ids: selectedIds, isActive: true })}
                disabled={bulkStatusMutation.isPending}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                Activate
              </button>
              <button
                onClick={() => bulkStatusMutation.mutate({ ids: selectedIds, isActive: false })}
                disabled={bulkStatusMutation.isPending}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
              >
                Deactivate
              </button>
              <button
                onClick={() => setShowBulkDeleteModal(true)}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Delete
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="p-1 rounded-lg hover:bg-sky-100 text-sky-700 text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 4. Main Section: Table (Left) + Details Panel (Right) ── */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        {/* ── Table Container (Flex 1) ── */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          <div className="bg-white dark:bg-card border border-slate-200/80 dark:border-border rounded-2xl overflow-hidden shadow-xs">
            {loadingUsers ? (
              <div className="p-8 space-y-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="flex items-center gap-4 animate-pulse">
                    <div className="w-5 h-5 bg-slate-200 rounded" />
                    <div className="w-10 h-10 rounded-full bg-slate-200 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-slate-200 rounded w-1/4" />
                      <div className="h-3 bg-slate-100 rounded w-1/6" />
                    </div>
                    <div className="h-4 bg-slate-200 rounded w-1/6" />
                    <div className="h-4 bg-slate-200 rounded w-1/12" />
                  </div>
                ))}
              </div>
            ) : usersError ? (
              <div className="p-12 text-center space-y-3">
                <RiErrorWarningLine className="text-4xl text-rose-500 mx-auto" />
                <h3 className="font-bold text-base text-foreground">Failed to load user records</h3>
                <p className="text-xs text-muted-foreground">
                  Could not retrieve database accounts. Please retry.
                </p>
                <button
                  onClick={() => refetchUsers()}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold"
                >
                  Retry Connection
                </button>
              </div>
            ) : users.length === 0 ? (
              <div className="p-16 text-center space-y-3">
                <RiUserLine className="text-5xl text-slate-300 dark:text-muted mx-auto" />
                <h3 className="font-bold text-base text-foreground">No Users Found</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  No accounts match your current search and role filters. Try adjusting or clearing filters.
                </p>
                <button
                  onClick={handleClearFilters}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-semibold hover:bg-muted"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-border bg-slate-50/70 dark:bg-muted/30 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={allCurrentPageSelected}
                          onChange={toggleSelectAll}
                          className="rounded border-slate-300 text-primary focus:ring-primary/20 cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Phone</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Joined At</th>
                      <th className="py-3 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-border/50">
                    {users.map((user) => {
                      const isSelectedRow = selectedUserId === user.id;
                      const isChecked = selectedIds.includes(user.id);
                      const { date, time } = formatDate(user.createdAt);

                      return (
                        <tr
                          key={user.id}
                          onClick={() => setSelectedUserId(user.id)}
                          className={`transition-colors cursor-pointer ${
                            isSelectedRow
                              ? "bg-sky-50/60 dark:bg-sky-950/20"
                              : "hover:bg-slate-50/80 dark:hover:bg-muted/10"
                          }`}
                        >
                          {/* Selection Checkbox */}
                          <td
                            className="py-3 px-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleSelectUser(user.id)}
                              className="rounded border-slate-300 text-primary focus:ring-primary/20 cursor-pointer"
                            />
                          </td>

                          {/* User Avatar + Name + User ID */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              {user.profilePictureUrl ? (
                                <img
                                  src={user.profilePictureUrl}
                                  alt={user.fullName}
                                  className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-200 dark:border-border"
                                />
                              ) : (
                                <div
                                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 border ${getInitialsStyle(
                                    user.fullName || user.email
                                  )}`}
                                >
                                  {getInitials(user.fullName || user.email)}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 dark:text-white truncate">
                                  {user.fullName || "Unnamed User"}
                                </p>
                                <p className="text-[11px] font-mono text-slate-400">
                                  {user.userCode}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Email */}
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                            <span className="truncate block max-w-[180px]">{user.email}</span>
                          </td>

                          {/* Phone */}
                          <td className="py-3 px-4 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {user.phoneNumber || "—"}
                          </td>

                          {/* Role Badge */}
                          <td className="py-3 px-4 whitespace-nowrap">
                            {user.role === "Student" && (
                              <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                                Student
                              </span>
                            )}
                            {user.role === "Instructor" && (
                              <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                Instructor
                              </span>
                            )}
                            {user.role === "Admin" && (
                              <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                Admin
                              </span>
                            )}
                            {user.role !== "Student" &&
                              user.role !== "Instructor" &&
                              user.role !== "Admin" && (
                                <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200">
                                  {user.role}
                                </span>
                              )}
                          </td>

                          {/* Status Badge */}
                          <td className="py-3 px-4 whitespace-nowrap">
                            {user.isActive ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                                Inactive
                              </span>
                            )}
                          </td>

                          {/* Joined Date & Time */}
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="leading-tight">
                              <p className="text-slate-700 dark:text-slate-200 font-medium">
                                {date}
                              </p>
                              {time && <p className="text-[11px] text-slate-400">{time}</p>}
                            </div>
                          </td>

                          {/* Actions: View + 3-dots */}
                          <td
                            className="py-3 px-4 text-center whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-center gap-1.5 relative">
                              <button
                                onClick={() => setSelectedUserId(user.id)}
                                className="px-3 py-1 rounded-lg border border-slate-200 dark:border-border hover:bg-slate-100 dark:hover:bg-muted text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
                              >
                                View
                              </button>
                              <div className="relative">
                                <button
                                  onClick={() =>
                                    setActionMenuUserId(
                                      actionMenuUserId === user.id ? null : user.id
                                    )
                                  }
                                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-muted text-slate-500 hover:text-slate-800 dark:hover:text-white transition-all cursor-pointer"
                                >
                                  <RiMoreFill className="text-base" />
                                </button>

                                {/* Action Dropdown */}
                                {actionMenuUserId === user.id && (
                                  <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-border rounded-xl shadow-lg p-1.5 z-40 animate-scaleUp text-left">
                                    <button
                                      onClick={() => {
                                        setTargetUser(user);
                                        setShowEditUserModal(true);
                                        setActionMenuUserId(null);
                                      }}
                                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                    >
                                      <RiEditLine className="text-sm text-slate-400" />
                                      <span>Edit Profile</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        setTargetUser(user);
                                        setShowChangeRoleModal(true);
                                        setActionMenuUserId(null);
                                      }}
                                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                    >
                                      <RiShieldUserLine className="text-sm text-slate-400" />
                                      <span>Change Role</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        setTargetUser(user);
                                        setShowResetPasswordModal(true);
                                        setActionMenuUserId(null);
                                      }}
                                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                    >
                                      <RiKeyLine className="text-sm text-slate-400" />
                                      <span>Reset Password</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        setTargetUser(user);
                                        setShowDeactivateModal(true);
                                        setActionMenuUserId(null);
                                      }}
                                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                    >
                                      <RiForbidLine className="text-sm text-slate-400" />
                                      <span>
                                        {user.isActive ? "Deactivate" : "Activate"}
                                      </span>
                                    </button>
                                    <div className="border-t border-slate-100 dark:border-border my-1" />
                                    <button
                                      onClick={() => {
                                        setTargetUser(user);
                                        setShowDeleteModal(true);
                                        setActionMenuUserId(null);
                                      }}
                                      className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                                    >
                                      <RiDeleteBinLine className="text-sm text-rose-500" />
                                      <span>Delete User</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* ── Table Footer & Pagination ── */}
            {pagedUsers && pagedUsers.totalCount > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-200/80 dark:border-border bg-slate-50/40 dark:bg-muted/10 text-xs text-slate-500">
                <p>
                  Showing{" "}
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {(pageNumber - 1) * pageSize + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {Math.min(pageNumber * pageSize, pagedUsers.totalCount)}
                  </span>{" "}
                  of{" "}
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {pagedUsers.totalCount.toLocaleString()}
                  </span>{" "}
                  users
                </p>

                <div className="flex items-center gap-2">
                  {/* Page Controls */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                      disabled={pageNumber === 1}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-border hover:bg-slate-100 dark:hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <RiArrowLeftSLine className="text-base" />
                    </button>

                    {Array.from({ length: Math.min(5, pagedUsers.totalPages) }, (_, i) => {
                      const page = i + 1;
                      return (
                        <button
                          key={page}
                          onClick={() => setPageNumber(page)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            pageNumber === page
                              ? "bg-[#135C7C] text-white shadow-2xs"
                              : "border border-slate-200 dark:border-border hover:bg-slate-100 dark:hover:bg-muted text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {page}
                        </button>
                      );
                    })}

                    {pagedUsers.totalPages > 5 && (
                      <>
                        <span className="px-1 text-slate-400">...</span>
                        <button
                          onClick={() => setPageNumber(pagedUsers.totalPages)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold border border-slate-200 dark:border-border hover:bg-slate-100 transition-all cursor-pointer ${
                            pageNumber === pagedUsers.totalPages
                              ? "bg-[#135C7C] text-white"
                              : "text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {pagedUsers.totalPages}
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => setPageNumber((p) => Math.min(pagedUsers.totalPages, p + 1))}
                      disabled={pageNumber >= pagedUsers.totalPages}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-border hover:bg-slate-100 dark:hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <RiArrowRightSLine className="text-base" />
                    </button>
                  </div>

                  {/* Page Size Selector */}
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPageNumber(1);
                    }}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-border bg-white dark:bg-card text-xs font-medium cursor-pointer"
                  >
                    <option value={8}>8 / page</option>
                    <option value={16}>16 / page</option>
                    <option value={24}>24 / page</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── 5. User Details Right Side Panel (w-full lg:w-[380px]) ── */}
        {selectedUser && (
          <div className="w-full lg:w-[380px] shrink-0 bg-white dark:bg-card border border-slate-200/80 dark:border-border rounded-2xl p-5 shadow-xs space-y-5 animate-fadeIn">
            {/* Header: Title + Close Button */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border pb-3">
              <h3 className="font-extrabold text-base text-[#0C2237] dark:text-white">
                User Details
              </h3>
              <button
                onClick={() => setSelectedUserId(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-muted transition-colors cursor-pointer"
                title="Close panel"
              >
                <RiCloseLine className="text-lg" />
              </button>
            </div>

            {/* Profile Overview Header Card */}
            <div className="flex items-center gap-4">
              <div className="relative">
                {selectedUser.profilePictureUrl ? (
                  <img
                    src={selectedUser.profilePictureUrl}
                    alt={selectedUser.fullName}
                    className="w-16 h-16 rounded-full object-cover border-2 border-slate-100 dark:border-border shadow-xs"
                  />
                ) : (
                  <div
                    className={`w-16 h-16 rounded-full flex items-center justify-center font-extrabold text-lg border-2 ${getInitialsStyle(
                      selectedUser.fullName || selectedUser.email
                    )}`}
                  >
                    {getInitials(selectedUser.fullName || selectedUser.email)}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-base text-slate-900 dark:text-white truncate">
                    {selectedUser.fullName || "Unnamed User"}
                  </h4>
                  <button
                    onClick={() => {
                      setTargetUser(selectedUser);
                      setShowEditUserModal(true);
                    }}
                    className="p-1 text-slate-400 hover:text-primary transition-colors cursor-pointer"
                    title="Edit profile"
                  >
                    <RiEditLine className="text-base" />
                  </button>
                </div>
                <p className="text-xs text-slate-500 truncate">{selectedUser.email}</p>
                <p className="text-xs font-mono text-slate-400 truncate">
                  {selectedUser.phoneNumber || "—"}
                </p>
                <div className="mt-1">
                  {selectedUser.isActive ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      ✓ Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-500">
                      ✕ Inactive
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Detail Tabs Navigation */}
            <div className="flex items-center border-b border-slate-200 dark:border-border text-xs font-semibold">
              {(["Profile", "Activity", "Enrollments", "Settings"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`pb-2.5 px-3 -mb-px transition-colors cursor-pointer ${
                    activeTab === tab
                      ? "border-b-2 border-[#135C7C] text-[#135C7C] dark:text-sky-400 font-bold"
                      : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* ── Tab 1: Profile ── */}
            {activeTab === "Profile" && (
              <div className="space-y-5">
                {/* Basic Information Section */}
                <div className="space-y-2.5">
                  <h5 className="font-bold text-xs uppercase tracking-wider text-slate-400">
                    Basic Information
                  </h5>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <RiUserLine className="text-slate-400" /> Full Name
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {selectedUser.fullName || "—"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <RiUserLine className="text-slate-400" /> Email
                      </span>
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[170px]">
                        {selectedUser.email}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <RiUserLine className="text-slate-400" /> Phone Number
                      </span>
                      <span className="font-mono text-slate-800 dark:text-slate-200">
                        {selectedUser.phoneNumber || "—"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <RiShieldUserLine className="text-slate-400" /> Role
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                        ✓ {selectedUser.role}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <RiCheckboxCircleLine className="text-slate-400" /> Status
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          selectedUser.isActive
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200"
                        }`}
                      >
                        {selectedUser.isActive ? "✓ Active" : "✕ Inactive"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <RiCalendarLine className="text-slate-400" /> Joined At
                      </span>
                      <span className="text-slate-700 dark:text-slate-300 font-medium">
                        {formatDate(selectedUser.createdAt).date}{" "}
                        {formatDate(selectedUser.createdAt).time}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <RiFileCopyLine className="text-slate-400" /> User ID
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="font-mono text-slate-700 dark:text-slate-300">
                          {selectedUser.userCode}
                        </span>
                        <button
                          onClick={() => copyToClipboard(selectedUser.id)}
                          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                          title="Copy Full ID"
                        >
                          <RiFileCopyLine className="text-xs" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Profile Picture Management Section */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-border">
                  <h5 className="font-bold text-xs uppercase tracking-wider text-slate-400">
                    Profile Picture
                  </h5>
                  <div className="flex items-center gap-3">
                    {selectedUser.profilePictureUrl ? (
                      <img
                        src={selectedUser.profilePictureUrl}
                        alt={selectedUser.fullName}
                        className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-xs shrink-0 border ${getInitialsStyle(
                          selectedUser.fullName || selectedUser.email
                        )}`}
                      >
                        {getInitials(selectedUser.fullName || selectedUser.email)}
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {/* Hidden input for upload */}
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              uploadPhotoMutation.mutate({
                                id: selectedUser.id,
                                file,
                              });
                            }
                          }}
                          accept="image/*"
                          className="hidden"
                        />
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploadPhotoMutation.isPending}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-border bg-white dark:bg-card hover:bg-slate-50 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shadow-2xs"
                        >
                          <RiUpload2Line />
                          <span>
                            {uploadPhotoMutation.isPending ? "Uploading..." : "Change Photo"}
                          </span>
                        </button>

                        {selectedUser.profilePictureUrl && (
                          <button
                            onClick={() => deletePhotoMutation.mutate(selectedUser.id)}
                            disabled={deletePhotoMutation.isPending}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-[11px] font-semibold text-rose-600 dark:text-rose-300 cursor-pointer shadow-2xs"
                          >
                            <RiDeleteBinLine />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Supported: JPG, PNG (max. 2MB)
                      </p>
                    </div>
                  </div>
                </div>

                {/* Recent Enrollments Section */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-border">
                  <div className="flex items-center justify-between">
                    <h5 className="font-bold text-xs uppercase tracking-wider text-slate-400">
                      Recent Enrollments
                    </h5>
                    <button
                      onClick={() => setActiveTab("Enrollments")}
                      className="text-xs text-[#135C7C] dark:text-sky-400 hover:underline font-semibold cursor-pointer"
                    >
                      View All
                    </button>
                  </div>

                  {selectedUser.enrolledCourses.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-border text-center text-xs text-slate-400">
                      No courses enrolled yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {selectedUser.enrolledCourses.slice(0, 3).map((c) => (
                        <div
                          key={c.courseId}
                          className="flex items-center justify-between p-2 rounded-xl border border-slate-200/70 dark:border-border/60 hover:bg-slate-50 dark:hover:bg-muted/20 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 relative shrink-0">
                              <Image
                                src={
                                  c.thumbnailUrl ||
                                  "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80"
                                }
                                alt={c.courseTitle}
                                fill
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate">
                                {c.courseTitle}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                Enrolled: {formatDate(c.enrolledAt).date}
                              </p>
                            </div>
                          </div>
                          <RiArrowRightSLine className="text-slate-400 shrink-0 text-base" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Action Buttons */}
                <div className="pt-3 border-t border-slate-100 dark:border-border space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        setTargetUser(selectedUser);
                        setShowResetPasswordModal(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer transition-all"
                    >
                      <RiKeyLine className="text-sm" />
                      <span>Reset Password</span>
                    </button>

                    <button
                      onClick={() => {
                        setTargetUser(selectedUser);
                        setShowDeactivateModal(true);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-semibold shadow-2xs cursor-pointer transition-all ${
                        selectedUser.isActive
                          ? "border-rose-200 dark:border-rose-900/60 bg-white dark:bg-card text-rose-600 hover:bg-rose-50"
                          : "border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-card text-emerald-600 hover:bg-emerald-50"
                      }`}
                    >
                      <RiForbidLine className="text-sm" />
                      <span>{selectedUser.isActive ? "Deactivate" : "Activate"}</span>
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      setTargetUser(selectedUser);
                      setShowDeleteModal(true);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs cursor-pointer transition-all"
                  >
                    <RiDeleteBinLine className="text-sm" />
                    <span>Delete User</span>
                  </button>
                </div>
              </div>
            )}

            {/* ── Tab 2: Activity ── */}
            {activeTab === "Activity" && (
              <div className="space-y-4">
                <h5 className="font-bold text-xs uppercase tracking-wider text-slate-400">
                  Account Activity Timeline
                </h5>
                {selectedUser.activities?.length === 0 ? (
                  <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                    No activity records recorded yet.
                  </div>
                ) : (
                  <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-border">
                    {selectedUser.activities?.map((act) => (
                      <div key={act.id} className="relative group">
                        {/* Dot indicator */}
                        <div className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-white dark:bg-card border-2 border-primary" />
                        <div>
                          <p className="font-bold text-xs text-slate-800 dark:text-slate-200">
                            {act.title}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{act.description}</p>
                          <span className="text-[10px] text-slate-400 block mt-1">
                            {formatDate(act.timestamp).date} {formatDate(act.timestamp).time}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Tab 3: Enrollments ── */}
            {activeTab === "Enrollments" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h5 className="font-bold text-xs uppercase tracking-wider text-slate-400">
                    Course Enrollments ({selectedUser.enrolledCourses.length})
                  </h5>
                  <button
                    onClick={() => setShowManualEnrollModal(true)}
                    className="inline-flex items-center gap-1 text-xs text-primary font-bold hover:underline cursor-pointer"
                  >
                    <RiAddLine /> Assign Course
                  </button>
                </div>

                {selectedUser.enrolledCourses.length === 0 ? (
                  <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400 space-y-2">
                    <p>No enrollments on record.</p>
                    <button
                      onClick={() => setShowManualEnrollModal(true)}
                      className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold"
                    >
                      Enroll in Course
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedUser.enrolledCourses.map((c) => (
                      <div
                        key={c.courseId}
                        className="p-3 rounded-xl border border-slate-200 dark:border-border bg-slate-50/50 dark:bg-muted/10 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h6 className="font-bold text-xs text-slate-800 dark:text-slate-200">
                              {c.courseTitle}
                            </h6>
                            <p className="text-[11px] text-slate-400">
                              Enrolled: {formatDate(c.enrolledAt).date}
                            </p>
                          </div>
                          <button
                            onClick={() =>
                              unenrollMutation.mutate({
                                userId: selectedUser.id,
                                courseId: c.courseId,
                              })
                            }
                            disabled={unenrollMutation.isPending}
                            className="text-[11px] text-rose-500 hover:text-rose-700 font-semibold cursor-pointer"
                          >
                            Unenroll
                          </button>
                        </div>

                        {/* Progress Bar */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-slate-500">
                            <span>
                              {c.completedLessonsCount} / {c.totalLessonsCount} Lessons
                            </span>
                            <span className="font-bold text-primary">
                              {c.progressPercentage}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-border overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full transition-all"
                              style={{ width: `${c.progressPercentage}%` }}
                            />
                          </div>
                        </div>

                        {c.certificateNumber && (
                          <div className="flex items-center gap-1.5 pt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <RiAwardLine />
                            <span>Certificate #{c.certificateNumber}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Tab 4: Settings ── */}
            {activeTab === "Settings" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const data: UpdateUserDto = {
                    fullName: (form.elements.namedItem("fullName") as HTMLInputElement).value,
                    phoneNumber: (form.elements.namedItem("phoneNumber") as HTMLInputElement).value,
                    role: (form.elements.namedItem("role") as HTMLSelectElement).value,
                    isActive: (form.elements.namedItem("isActive") as HTMLInputElement).checked,
                  };
                  updateUserMutation.mutate({ id: selectedUser.id, data });
                }}
                className="space-y-4"
              >
                <h5 className="font-bold text-xs uppercase tracking-wider text-slate-400">
                  Account Settings
                </h5>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    defaultValue={selectedUser.fullName}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    name="phoneNumber"
                    defaultValue={selectedUser.phoneNumber || ""}
                    placeholder="+8801XXXXXXXXX"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Role Assignment
                  </label>
                  <select
                    name="role"
                    defaultValue={selectedUser.role}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20 cursor-pointer"
                  >
                    <option value="Student">Student</option>
                    <option value="Instructor">Instructor</option>
                    <option value="Admin">Admin</option>
                    <option value="User">User</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="isActiveToggle"
                    name="isActive"
                    defaultChecked={selectedUser.isActive}
                    className="rounded border-slate-300 text-primary cursor-pointer"
                  />
                  <label
                    htmlFor="isActiveToggle"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Account Active (permit system login)
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={updateUserMutation.isPending}
                  className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-all cursor-pointer shadow-xs"
                >
                  {updateUserMutation.isPending ? "Saving..." : "Save Settings"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* ── 6. Modals ── */}

      {/* Add User Modal */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-border rounded-2xl p-6 shadow-2xl space-y-5 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border pb-3">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                Add New User
              </h3>
              <button
                onClick={() => setShowAddUserModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-muted text-slate-400"
              >
                <RiCloseLine className="text-xl" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const dto: CreateUserDto = {
                  fullName: (form.elements.namedItem("fullName") as HTMLInputElement).value,
                  email: (form.elements.namedItem("email") as HTMLInputElement).value,
                  phoneNumber:
                    (form.elements.namedItem("phoneNumber") as HTMLInputElement).value ||
                    undefined,
                  password: (form.elements.namedItem("password") as HTMLInputElement).value,
                  role: (form.elements.namedItem("role") as HTMLSelectElement).value,
                  isActive: true,
                };
                createUserMutation.mutate(dto);
              }}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="fullName"
                  placeholder="e.g. Shahriar Rahman"
                  required
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email Address *
                </label>
                <input
                  type="email"
                  name="email"
                  placeholder="e.g. shahriar@gmail.com"
                  required
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Phone Number
                </label>
                <input
                  type="text"
                  name="phoneNumber"
                  placeholder="e.g. +8801712345678"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Initial Password *
                </label>
                <input
                  type="password"
                  name="password"
                  placeholder="Minimum 6 characters"
                  required
                  minLength={6}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Role Assignment *
                </label>
                <select
                  name="role"
                  defaultValue="Student"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20 cursor-pointer"
                >
                  <option value="Student">Student (Learner)</option>
                  <option value="Instructor">Instructor (Trainer)</option>
                  <option value="Admin">Admin (Administrator)</option>
                  <option value="User">User (Standard)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-border">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createUserMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-all cursor-pointer"
                >
                  {createUserMutation.isPending ? "Creating..." : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditUserModal && targetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-border rounded-2xl p-6 shadow-2xl space-y-5 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border pb-3">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                Edit User Profile
              </h3>
              <button
                onClick={() => setShowEditUserModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <RiCloseLine className="text-xl" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const dto: UpdateUserDto = {
                  fullName: (form.elements.namedItem("fullName") as HTMLInputElement).value,
                  phoneNumber: (form.elements.namedItem("phoneNumber") as HTMLInputElement).value,
                  role: (form.elements.namedItem("role") as HTMLSelectElement).value,
                  isActive: (form.elements.namedItem("isActive") as HTMLInputElement).checked,
                };
                updateUserMutation.mutate({ id: targetUser.id, data: dto });
              }}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="fullName"
                  defaultValue={targetUser.fullName}
                  required
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="text"
                  value={targetUser.email}
                  disabled
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-border bg-slate-100 dark:bg-muted text-xs text-slate-400 cursor-not-allowed"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Phone Number
                </label>
                <input
                  type="text"
                  name="phoneNumber"
                  defaultValue={targetUser.phoneNumber || ""}
                  placeholder="+8801XXXXXXXXX"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Role Assignment
                </label>
                <select
                  name="role"
                  defaultValue={targetUser.role}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20 cursor-pointer"
                >
                  <option value="Student">Student</option>
                  <option value="Instructor">Instructor</option>
                  <option value="Admin">Admin</option>
                  <option value="User">User</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="modalIsActiveToggle"
                  name="isActive"
                  defaultChecked={targetUser.isActive}
                  className="rounded border-slate-300 text-primary cursor-pointer"
                />
                <label
                  htmlFor="modalIsActiveToggle"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Account Active
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-border">
                <button
                  type="button"
                  onClick={() => setShowEditUserModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateUserMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-all cursor-pointer"
                >
                  {updateUserMutation.isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Role Modal */}
      {showChangeRoleModal && targetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-border rounded-2xl p-6 shadow-2xl space-y-4 animate-scaleUp">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              Change Role for {targetUser.fullName || targetUser.email}
            </h3>
            <p className="text-xs text-slate-500">
              Select the new security and access permissions for this account.
            </p>

            <div className="space-y-2">
              {["Student", "Instructor", "Admin", "User"].map((role) => (
                <button
                  key={role}
                  onClick={() => changeRoleMutation.mutate({ id: targetUser.id, role })}
                  disabled={changeRoleMutation.isPending}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                    targetUser.role === role
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-slate-200 dark:border-border hover:bg-slate-50 dark:hover:bg-muted"
                  }`}
                >
                  <span>{role}</span>
                  {targetUser.role === role && <RiCheckLine className="text-base" />}
                </button>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowChangeRoleModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {showResetPasswordModal && targetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-border rounded-2xl p-6 shadow-2xl space-y-4 animate-scaleUp">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              Reset Password
            </h3>
            <p className="text-xs text-slate-500">
              Set a secure new password for{" "}
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {targetUser.fullName || targetUser.email}
              </span>
              . All existing active sessions and refresh tokens will be invalidated immediately.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const pass = (e.currentTarget.elements.namedItem("newPassword") as HTMLInputElement)
                  .value;
                resetPasswordMutation.mutate({ id: targetUser.id, pass });
              }}
              className="space-y-3"
            >
              <input
                type="text"
                name="newPassword"
                placeholder="Enter new password (min. 6 chars)"
                required
                minLength={6}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-xs text-foreground focus:ring-2 focus:ring-primary/20"
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResetPasswordModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetPasswordMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-all cursor-pointer"
                >
                  {resetPasswordMutation.isPending ? "Resetting..." : "Apply Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deactivate / Activate Confirmation Modal */}
      {showDeactivateModal && targetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-border rounded-2xl p-6 shadow-2xl space-y-4 animate-scaleUp">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              {targetUser.isActive ? "Deactivate Account" : "Activate Account"}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Are you sure you want to{" "}
              {targetUser.isActive
                ? "deactivate this account? The user will immediately be logged out and cannot sign in until reactivated."
                : "reactivate this account? The user will regain access to platform trainings and features."}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowDeactivateModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  toggleStatusMutation.mutate({
                    id: targetUser.id,
                    isActive: !targetUser.isActive,
                  })
                }
                disabled={toggleStatusMutation.isPending}
                className={`px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer ${
                  targetUser.isActive
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {toggleStatusMutation.isPending
                  ? "Processing..."
                  : targetUser.isActive
                  ? "Confirm Deactivate"
                  : "Confirm Activate"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete User Modal */}
      {showDeleteModal && targetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-border rounded-2xl p-6 shadow-2xl space-y-4 animate-scaleUp">
            <h3 className="font-extrabold text-base text-rose-600 flex items-center gap-2">
              <RiDeleteBinLine /> Delete User Account
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Are you sure you want to delete{" "}
              <span className="font-bold text-slate-900 dark:text-white">
                {targetUser.fullName || targetUser.email}
              </span>
              ? This action will permanently remove their profile, enrollment records, and active credentials.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteUserMutation.mutate(targetUser.id)}
                disabled={deleteUserMutation.isPending}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                {deleteUserMutation.isPending ? "Deleting..." : "Permanently Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Modal */}
      {showBulkDeleteModal && selectedIds.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-border rounded-2xl p-6 shadow-2xl space-y-4 animate-scaleUp">
            <h3 className="font-extrabold text-base text-rose-600 flex items-center gap-2">
              <RiDeleteBinLine /> Bulk Delete Users
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Are you sure you want to permanently delete{" "}
              <span className="font-bold text-slate-900 dark:text-white">
                {selectedIds.length} selected accounts
              </span>
              ? This action cannot be undone. Protected administrator accounts will be preserved.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowBulkDeleteModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => bulkDeleteMutation.mutate(selectedIds)}
                disabled={bulkDeleteMutation.isPending}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                {bulkDeleteMutation.isPending ? "Deleting..." : "Confirm Bulk Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Date Filter Modal */}
      {showDateFilterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-border rounded-2xl p-6 shadow-2xl space-y-4 animate-scaleUp">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              Filter by Registration Date
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-foreground"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card text-foreground"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-border">
              <button
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setShowDateFilterModal(false);
                }}
                className="text-xs text-rose-500 hover:underline font-semibold"
              >
                Clear Dates
              </button>
              <button
                onClick={() => setShowDateFilterModal(false)}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Course Enrollment Modal */}
      {showManualEnrollModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-border rounded-2xl p-6 shadow-2xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-border pb-3">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                Assign Course to {selectedUser.fullName || selectedUser.email}
              </h3>
              <button
                onClick={() => setShowManualEnrollModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <RiCloseLine className="text-xl" />
              </button>
            </div>

            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {courses.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">No published courses available.</p>
              ) : (
                courses.map((course) => {
                  const isEnrolled = selectedUser.enrolledCourses.some((c) => c.courseId === course.id);
                  return (
                    <div
                      key={course.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-border hover:bg-slate-50 dark:hover:bg-muted/10 transition-colors"
                    >
                      <div className="min-w-0 pr-2">
                        <h5 className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate">
                          {course.title}
                        </h5>
                        <p className="text-[11px] text-slate-400">
                          ৳{course.price.toLocaleString()} • {course.instructorName || "VDCBD Faculty"}
                        </p>
                      </div>
                      <div className="shrink-0">
                        {isEnrolled ? (
                          <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                            Enrolled
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              enrollMutation.mutate({
                                userId: selectedUser.id,
                                courseId: course.id,
                              });
                              setShowManualEnrollModal(false);
                            }}
                            disabled={enrollMutation.isPending}
                            className="px-3 py-1 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-all cursor-pointer"
                          >
                            Assign
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-border">
              <button
                onClick={() => setShowManualEnrollModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
