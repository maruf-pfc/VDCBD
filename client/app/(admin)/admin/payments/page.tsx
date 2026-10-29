"use client";

import * as React from "react";
import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  RiShieldCheckLine,
  RiCheckLine,
  RiTimeLine,
  RiRefreshLine,
  RiDownload2Line,
  RiSearchLine,
  RiCloseLine,
  RiFileCopyLine,
  RiMore2Fill,
  RiArrowRightSLine,
  RiUserLine,
  RiBookOpenLine,
  RiBankCardLine,
  RiAlertLine,
  RiExternalLinkLine,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiArrowGoBackLine,
} from "react-icons/ri";
import { paymentService } from "@/services/payment.service";
import { courseService } from "@/services/course.service";
import type { PaymentRecordDetailDto, PaymentFilterParams } from "@/types";

// ── Native Sparkline Component ──
function Sparkline({ data, color }: { data: number[]; color: string }) {
  const points = data && data.length >= 2 ? data : [2, 5, 4, 8, 7, 10, 8];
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

// ── Helper: Format Currency ──
function formatCurrency(amount: number, currency = "BDT"): string {
  return `৳${Number(amount || 0).toLocaleString("en-US")}`;
}

// ── Helper: Format Date & Time ──
function formatDateTime(dateStr?: string | null): { date: string; time: string } {
  if (!dateStr) return { date: "—", time: "—" };
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return { date: "—", time: "—" };

  const date = d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const time = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return { date, time };
}

// ── Helper: Map Course Thumbnails ──
function getCourseThumbnail(title?: string): string {
  const t = (title || "").toLowerCase();
  if (t.includes("autocad")) return "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80";
  if (t.includes("interior")) return "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&auto=format&fit=crop&q=80";
  if (t.includes("revit")) return "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80";
  if (t.includes("structural") || t.includes("etabs")) return "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80";
  return "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=800&auto=format&fit=crop&q=80";
}

// ── Payment Method Logo Component ──
function PaymentMethodBadge({ method }: { method?: string | null }) {
  const m = (method || "").toLowerCase();

  if (m.includes("bkash")) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFF0F5] dark:bg-pink-950/30 text-[#D12053] dark:text-pink-300 font-bold text-[11px] border border-[#F8BBD0] dark:border-pink-900/40 shadow-2xs">
        <img
          src="/payments/bkash.png"
          alt="bKash"
          className="w-4 h-4 object-contain shrink-0"
        />
        <span>bKash</span>
      </span>
    );
  }

  if (m.includes("ssl")) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-[#004A8F] shadow-2xs border border-[#00386C]">
        <img
          src="/payments/sslcommerz.png"
          alt="SSLCommerz"
          className="h-4.5 w-auto max-w-[85px] object-contain shrink-0 brightness-110"
        />
      </span>
    );
  }

  if (m.includes("nagad")) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FEF5E7] dark:bg-amber-950/30 text-[#D35400] dark:text-amber-400 font-bold text-[11px] border border-[#FAD7A0] dark:border-amber-900/40 shadow-2xs">
        <img
          src="/payments/nagad.png"
          alt="Nagad"
          className="w-4 h-4 object-contain shrink-0"
        />
        <span>Nagad</span>
      </span>
    );
  }

  if (m.includes("rocket")) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5EEF8] dark:bg-purple-950/30 text-[#8E44AD] dark:text-purple-300 font-bold text-[11px] border border-[#D7BDE2] dark:border-purple-900/40 shadow-2xs">
        <img
          src="/payments/rocket.png"
          alt="Rocket"
          className="w-4 h-4 object-contain shrink-0"
        />
        <span>Rocket</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-[11px] border border-slate-200 dark:border-slate-700 shadow-2xs">
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0 text-slate-600 dark:text-slate-300" fill="currentColor">
        <path d="M12 2L2 7v2h20V7L12 2zm-8 8v8h2v-8H4zm5 0v8h2v-8H9zm5 0v8h2v-8h-2zm5 0v8h2v-8h-2zM2 20v2h20v-2H2z" />
      </svg>
      <span>{method || "Bank Transfer"}</span>
    </span>
  );
}

// ── Helper: Student Initials ──
function getInitials(name?: string): string {
  if (!name) return "ST";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

type TabType = "all" | "pending" | "approved" | "refunded";

export default function AdminPaymentsPage() {
  const queryClient = useQueryClient();

  // Tab & Filters State
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [courseFilter, setCourseFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Selection & Drawer State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [drawerPayment, setDrawerPayment] = useState<PaymentRecordDetailDto | null>(null);
  const [activeKebabId, setActiveKebabId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Sync activeTab with statusFilter
  const effectiveStatus = useMemo(() => {
    if (activeTab === "all") return statusFilter;
    return activeTab;
  }, [activeTab, statusFilter]);

  // Queries
  const { data: summaryRes, refetch: refetchSummary } = useQuery({
    queryKey: ["admin-payment-summary"],
    queryFn: () => paymentService.getSummary(),
    staleTime: 30000,
  });

  const { data: coursesRes } = useQuery({
    queryKey: ["admin-courses-dropdown"],
    queryFn: () => courseService.getAll(false),
    staleTime: 60000,
  });

  const filterParams: PaymentFilterParams = useMemo(
    () => ({
      pageNumber: page,
      pageSize,
      search: debouncedSearch || undefined,
      status: effectiveStatus !== "all" ? effectiveStatus : undefined,
      paymentMethod: methodFilter !== "all" ? methodFilter : undefined,
      courseId: courseFilter !== "all" ? courseFilter : undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      sortBy: "date_desc",
    }),
    [page, pageSize, debouncedSearch, effectiveStatus, methodFilter, courseFilter, fromDate, toDate]
  );

  const {
    data: paymentsRes,
    isLoading: isPaymentsLoading,
    refetch: refetchPayments,
  } = useQuery({
    queryKey: ["admin-payments-list", filterParams],
    queryFn: () => paymentService.getFilteredPayments(filterParams),
    staleTime: 30000,
  });

  const summary = summaryRes?.data;
  const pagedResult = paymentsRes?.data;
  const payments = pagedResult?.items ?? [];
  const totalCount = pagedResult?.totalCount ?? 0;
  const totalPages = pagedResult?.totalPages ?? 1;
  const coursesList = coursesRes?.data ?? [];

  // Mutations
  const approveMutation = useMutation({
    mutationFn: (id: string) => paymentService.approvePayment(id),
    onSuccess: () => {
      toast.success("Payment verified and student enrolled successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-payment-summary"] });
      queryClient.invalidateQueries({ queryKey: ["admin-payments-list"] });
      if (drawerPayment) {
        setDrawerPayment((prev) =>
          prev
            ? {
                ...prev,
                status: "Approved",
                isEnrolled: true,
                enrollmentIsActive: true,
                enrolledAt: new Date().toISOString(),
              }
            : null
        );
      }
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to verify payment.");
    },
  });

  const refundMutation = useMutation({
    mutationFn: (id: string) => paymentService.refundPayment(id),
    onSuccess: () => {
      toast.success("Payment marked as Refunded and enrollment revoked.");
      queryClient.invalidateQueries({ queryKey: ["admin-payment-summary"] });
      queryClient.invalidateQueries({ queryKey: ["admin-payments-list"] });
      if (drawerPayment) {
        setDrawerPayment((prev) =>
          prev
            ? {
                ...prev,
                status: "Refunded",
                isEnrolled: false,
                enrollmentIsActive: false,
              }
            : null
        );
      }
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || "Failed to process refund.");
    },
  });

  // Manual Refresh Handler
  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      await Promise.all([
        paymentService.getSummary(true),
        refetchSummary(),
        refetchPayments(),
      ]);
      toast.success("Payment data refreshed from database!");
    } catch {
      toast.error("Failed to refresh payment data.");
    } finally {
      setIsRefreshing(false);
    }
  };

  // Clear filters
  const handleClearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setMethodFilter("all");
    setCourseFilter("all");
    setFromDate("");
    setToDate("");
    setActiveTab("all");
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    search ||
      (statusFilter !== "all" && activeTab === "all") ||
      methodFilter !== "all" ||
      courseFilter !== "all" ||
      fromDate ||
      toDate
  );

  // Export to CSV
  const handleExportCSV = () => {
    if (!payments || payments.length === 0) {
      toast.error("No transactions available to export.");
      return;
    }

    const headers = [
      "Student Name",
      "Email",
      "Course",
      "Transaction ID",
      "Amount",
      "Currency",
      "Payment Method",
      "Status",
      "Date",
      "Enrolled",
    ];

    const rows = payments.map((p) => [
      `"${p.userFullName.replace(/"/g, '""')}"`,
      `"${p.userEmail.replace(/"/g, '""')}"`,
      `"${p.courseTitle.replace(/"/g, '""')}"`,
      `"${p.transactionId || ""}"`,
      p.amount,
      p.currency,
      `"${p.paymentMethod || ""}"`,
      p.status,
      `"${p.createdAt}"`,
      p.isEnrolled ? "Yes" : "No",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `vdcbd_payments_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Payments exported as CSV successfully!");
  };

  // Copy to clipboard helper
  const handleCopy = (text?: string | null, label = "ID") => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  // Select all checkbox
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(payments.map((p) => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-5 sm:gap-6 pb-12 animate-fade-in relative">
      {/* ── 1. Breadcrumb ── */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        <Link href="/admin" className="hover:text-primary transition-colors">
          Admin
        </Link>
        <RiArrowRightSLine className="text-sm text-slate-400" />
        <span className="text-[#0F172A] dark:text-slate-200 font-semibold">
          Payment & Enrollment Management
        </span>
      </nav>

      {/* ── 2. Hero Architectural Banner (Dedicated Payments Engineering Design) ── */}
      <div className="w-full relative rounded-2xl sm:rounded-3xl border border-sky-200/60 dark:border-slate-800 bg-[#E1F0F7] dark:bg-[#0B1E2E] overflow-hidden shadow-xs">
        {/* Full-Width Architectural Background Image */}
        <div className="absolute inset-0 w-full h-full pointer-events-none select-none">
          <img
            src="/admin-payments-banner-bg.png"
            alt="Payment and Enrollment Management"
            className="w-full h-full object-cover object-right"
          />
          {/* Subtle dark mode wash for accessibility */}
          <div className="absolute inset-0 bg-transparent dark:bg-slate-950/60 pointer-events-none" />
        </div>

        {/* Content inside Full-Width Banner */}
        <div className="relative z-10 p-5 sm:p-7 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-h-[140px] sm:min-h-[155px] md:min-h-[165px]">
          <div className="max-w-xl">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#0E7490] dark:text-[#38BDF8] mb-1.5 block">
              FINANCIAL OPERATIONS &amp; ENROLLMENTS
            </span>
            <h1 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold text-[#0F172A] dark:text-white leading-tight tracking-tight">
              Payment &amp; Enrollment Management
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-1.5 max-w-lg">
              Review transactions, verify payment statuses, and manage course enrollment access with real-time audit control.
            </p>
          </div>
        </div>
      </div>

      {/* ── 2. Four Summary KPI Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: All Payments */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-sky-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-sky-950/40 text-[#0284C7] dark:text-sky-400 flex items-center justify-center shrink-0">
              <RiBankCardLine className="text-xl" />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">All Payments</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
              {summary ? summary.totalPayments.toLocaleString("en-US") : "—"}
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                ↗ +12%
                <span className="text-[10px] text-slate-400 font-normal ml-1">Total transactions</span>
              </span>
              <Sparkline data={summary?.totalSparkline || [3, 4, 6, 8, 9, 12, 10]} color="#0284C7" />
            </div>
          </div>
        </div>

        {/* Card 2: Pending */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-amber-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] dark:bg-amber-950/40 text-[#D97706] dark:text-amber-400 flex items-center justify-center shrink-0">
              <RiTimeLine className="text-xl" />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">Pending</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
              {summary ? summary.pendingPayments.toLocaleString("en-US") : "—"}
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                ↘ -4%
                <span className="text-[10px] text-slate-400 font-normal ml-1">Awaiting verification</span>
              </span>
              <Sparkline data={summary?.pendingSparkline || [5, 4, 3, 2, 4, 3, 2]} color="#D97706" />
            </div>
          </div>
        </div>

        {/* Card 3: Approved */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-emerald-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] dark:bg-emerald-950/40 text-[#16A34A] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <RiCheckboxCircleLine className="text-xl" />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">Approved</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
              {summary ? summary.approvedPayments.toLocaleString("en-US") : "—"}
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                ↗ +18%
                <span className="text-[10px] text-slate-400 font-normal ml-1">Verified & enrolled</span>
              </span>
              <Sparkline data={summary?.approvedSparkline || [2, 4, 6, 7, 9, 11, 14]} color="#16A34A" />
            </div>
          </div>
        </div>

        {/* Card 4: Refunded */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-rose-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#FEE2E2] dark:bg-rose-950/40 text-[#DC2626] dark:text-rose-400 flex items-center justify-center shrink-0">
              <RiArrowGoBackLine className="text-xl" />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">Refunded</span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
              {summary ? summary.refundedPayments.toLocaleString("en-US") : "—"}
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-0.5">
                ↗ +7%
                <span className="text-[10px] text-slate-400 font-normal ml-1">Refunded transactions</span>
              </span>
              <Sparkline data={summary?.refundedSparkline || [1, 0, 1, 0, 0, 1, 0]} color="#DC2626" />
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Tabs & Actions Row ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-2">
        {/* Status Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            onClick={() => {
              setActiveTab("all");
              setPage(1);
            }}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all relative whitespace-nowrap cursor-pointer ${
              activeTab === "all"
                ? "text-[#135C7C] dark:text-[#39C2E3] border-b-2 border-[#135C7C] dark:border-[#39C2E3] -mb-[9px]"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            All ({summary?.totalPayments ?? 0})
          </button>
          <button
            onClick={() => {
              setActiveTab("pending");
              setPage(1);
            }}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all relative whitespace-nowrap cursor-pointer ${
              activeTab === "pending"
                ? "text-[#135C7C] dark:text-[#39C2E3] border-b-2 border-[#135C7C] dark:border-[#39C2E3] -mb-[9px]"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            Pending ({summary?.pendingPayments ?? 0})
          </button>
          <button
            onClick={() => {
              setActiveTab("approved");
              setPage(1);
            }}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all relative whitespace-nowrap cursor-pointer ${
              activeTab === "approved"
                ? "text-[#135C7C] dark:text-[#39C2E3] border-b-2 border-[#135C7C] dark:border-[#39C2E3] -mb-[9px]"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            Approved ({summary?.approvedPayments ?? 0})
          </button>
          <button
            onClick={() => {
              setActiveTab("refunded");
              setPage(1);
            }}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all relative whitespace-nowrap cursor-pointer ${
              activeTab === "refunded"
                ? "text-[#135C7C] dark:text-[#39C2E3] border-b-2 border-[#135C7C] dark:border-[#39C2E3] -mb-[9px]"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            Refunded ({summary?.refundedPayments ?? 0})
          </button>
        </div>

        {/* Right side Actions: Export & Refresh */}
        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <button
            onClick={handleExportCSV}
            title="Export filtered transactions to CSV"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A27] text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
          >
            <RiDownload2Line className="text-sm text-slate-500" />
            <span>Export</span>
          </button>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            title="Refresh payment data from database"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#135C7C] hover:bg-[#0f4b66] text-white text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-50"
          >
            <RiRefreshLine className={`text-sm ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ── 4. Compact Filter Toolbar ── */}
      <div className="flex flex-wrap items-center gap-2.5 bg-white dark:bg-[#0E1A27] p-3 sm:p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[220px]">
          <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, email, transaction ID, or course..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <RiCloseLine className="text-sm" />
            </button>
          )}
        </div>

        {/* Status Dropdown (if on All tab) */}
        {activeTab === "all" && (
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        )}

        {/* Payment Methods Dropdown */}
        <select
          value={methodFilter}
          onChange={(e) => {
            setMethodFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer"
        >
          <option value="all">All Payment Methods</option>
          <option value="bKash">bKash</option>
          <option value="SSLCommerz">SSLCommerz</option>
          <option value="Nagad">Nagad</option>
          <option value="Rocket">Rocket</option>
          <option value="Bank Transfer">Bank Transfer</option>
        </select>

        {/* Courses Dropdown */}
        <select
          value={courseFilter}
          onChange={(e) => {
            setCourseFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500 cursor-pointer max-w-[180px] truncate"
        >
          <option value="all">All Courses</option>
          {coursesList.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>

        {/* Date Filter Inputs */}
        <div className="flex items-center gap-1.5 text-xs">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            title="From date"
            className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-300 text-xs focus:outline-none"
          />
          <span className="text-slate-400 text-xs">-</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            title="To date"
            className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-700 dark:text-slate-300 text-xs focus:outline-none"
          />
        </div>

        {/* Clear Filters Button */}
        {hasActiveFilters && (
          <button
            onClick={handleClearFilters}
            className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* ── 5. Payment Transaction Table ── */}
      <div className="bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    checked={payments.length > 0 && selectedIds.length === payments.length}
                    className="rounded border-slate-300 text-[#135C7C] focus:ring-sky-500 cursor-pointer"
                  />
                </th>
                <th className="py-3.5 px-3">Student</th>
                <th className="py-3.5 px-3">Course</th>
                <th className="py-3.5 px-3">Transaction ID</th>
                <th className="py-3.5 px-3">Amount</th>
                <th className="py-3.5 px-3">Payment Method</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 px-3">Date</th>
                <th className="py-3.5 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isPaymentsLoading ? (
                // Skeletons
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-4 pl-4 pr-2">
                      <div className="w-4 h-4 bg-slate-200 dark:bg-slate-800 rounded" />
                    </td>
                    <td className="py-4 px-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800" />
                        <div className="space-y-1">
                          <div className="w-24 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
                          <div className="w-32 h-2.5 bg-slate-100 dark:bg-slate-800/60 rounded" />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-3">
                      <div className="w-36 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
                    </td>
                    <td className="py-4 px-3">
                      <div className="w-28 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
                    </td>
                    <td className="py-4 px-3">
                      <div className="w-16 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
                    </td>
                    <td className="py-4 px-3">
                      <div className="w-20 h-4 bg-slate-200 dark:bg-slate-800 rounded-full" />
                    </td>
                    <td className="py-4 px-3">
                      <div className="w-16 h-4 bg-slate-200 dark:bg-slate-800 rounded-full" />
                    </td>
                    <td className="py-4 px-3">
                      <div className="w-20 h-3 bg-slate-200 dark:bg-slate-800 rounded" />
                    </td>
                    <td className="py-4 pl-3 pr-4 text-right">
                      <div className="w-14 h-6 bg-slate-200 dark:bg-slate-800 rounded-lg ml-auto" />
                    </td>
                  </tr>
                ))
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    <RiBankCardLine className="text-4xl text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700 dark:text-slate-300">
                      No payment transactions found
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {hasActiveFilters
                        ? "Try adjusting your search criteria or clearing filters."
                        : "No payments recorded in the database yet."}
                    </p>
                    {hasActiveFilters && (
                      <button
                        onClick={handleClearFilters}
                        className="mt-3 px-3 py-1.5 text-xs font-semibold text-[#135C7C] bg-sky-50 dark:bg-sky-950/40 rounded-xl hover:bg-sky-100 transition-colors"
                      >
                        Reset Filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                payments.map((p) => {
                  const { date, time } = formatDateTime(p.createdAt);
                  const isPending =
                    p.status?.toLowerCase() === "pending";
                  const isApproved =
                    p.status?.toLowerCase() === "approved" ||
                    p.status?.toLowerCase() === "success" ||
                    p.status?.toLowerCase() === "verified";
                  const isFailed = p.status?.toLowerCase() === "failed";
                  const isRefunded = p.status?.toLowerCase() === "refunded";

                  return (
                    <tr
                      key={p.id}
                      onClick={() => setDrawerPayment(p)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-900/30 transition-colors cursor-pointer group"
                    >
                      {/* Checkbox */}
                      <td
                        className="py-3.5 pl-4 pr-2"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectRow(p.id);
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={() => handleSelectRow(p.id)}
                          className="rounded border-slate-300 text-[#135C7C] focus:ring-sky-500 cursor-pointer"
                        />
                      </td>

                      {/* Student */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          {p.userAvatar ? (
                            <img
                              src={p.userAvatar}
                              alt={p.userFullName}
                              className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-sky-100 dark:bg-sky-950/60 text-[#135C7C] dark:text-sky-300 font-bold text-xs flex items-center justify-center shrink-0 border border-sky-200/50">
                              {getInitials(p.userFullName)}
                            </div>
                          )}
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-[#0F172A] dark:text-white truncate">
                              {p.userFullName || "Student"}
                            </span>
                            <span className="text-[11px] text-slate-400 truncate">
                              {p.userEmail}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Course */}
                      <td className="py-3.5 px-3 max-w-[220px]">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 shadow-2xs">
                            <img
                              src={p.courseThumbnail || getCourseThumbnail(p.courseTitle)}
                              alt={p.courseTitle}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 line-clamp-1 text-xs">
                            {p.courseTitle}
                          </span>
                        </div>
                      </td>

                      {/* Transaction ID */}
                      <td
                        className="py-3.5 px-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5 font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/60 px-2 py-0.5 rounded-md text-[11px]">
                          <span>
                            {p.transactionId
                              ? p.transactionId.length > 16
                                ? `${p.transactionId.slice(0, 14)}...`
                                : p.transactionId
                              : "N/A"}
                          </span>
                          {p.transactionId && (
                            <button
                              onClick={() => handleCopy(p.transactionId, "Transaction ID")}
                              title="Copy transaction ID"
                              className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                            >
                              <RiFileCopyLine className="text-xs" />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-bold text-[#0F172A] dark:text-white text-xs sm:text-sm">
                            {formatCurrency(p.amount, p.currency)}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {p.currency || "BDT"}
                          </span>
                        </div>
                      </td>

                      {/* Payment Method */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <PaymentMethodBadge method={p.paymentMethod} />
                      </td>

                      {/* Status Badge */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {isPending ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40 text-[11px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                            Pending
                          </span>
                        ) : isApproved ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40 text-[11px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Approved
                          </span>
                        ) : isRefunded ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 text-[11px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            Refunded
                          </span>
                        ) : isFailed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 text-[11px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            Failed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold">
                            {p.status}
                          </span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                            {date}
                          </span>
                          <span className="text-[10px] text-slate-400">{time}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td
                        className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5 relative">
                          {isPending ? (
                            <button
                              onClick={() => approveMutation.mutate(p.id)}
                              disabled={approveMutation.isPending}
                              className="px-3 py-1 rounded-xl bg-[#135C7C] hover:bg-[#0f4b66] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                            >
                              Verify
                            </button>
                          ) : (
                            <button
                              onClick={() => setDrawerPayment(p)}
                              className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              View
                            </button>
                          )}

                          {/* Kebab menu */}
                          <button
                            onClick={() =>
                              setActiveKebabId((prev) => (prev === p.id ? null : p.id))
                            }
                            title="More actions"
                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <RiMore2Fill className="text-sm" />
                          </button>

                          {/* Kebab Dropdown Menu */}
                          {activeKebabId === p.id && (
                            <div className="absolute right-0 top-8 z-30 w-44 bg-white dark:bg-[#0E1A27] rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg py-1.5 animate-scale-up text-left">
                              <button
                                onClick={() => {
                                  setDrawerPayment(p);
                                  setActiveKebabId(null);
                                }}
                                className="w-full px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center gap-2"
                              >
                                <RiShieldCheckLine className="text-sm text-slate-400" />
                                View Details
                              </button>
                              {p.transactionId && (
                                <button
                                  onClick={() => {
                                    handleCopy(p.transactionId, "Transaction ID");
                                    setActiveKebabId(null);
                                  }}
                                  className="w-full px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center gap-2"
                                >
                                  <RiFileCopyLine className="text-sm text-slate-400" />
                                  Copy Transaction ID
                                </button>
                              )}
                              {isPending && (
                                <button
                                  onClick={() => {
                                    approveMutation.mutate(p.id);
                                    setActiveKebabId(null);
                                  }}
                                  className="w-full px-3 py-1.5 text-xs text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 flex items-center gap-2 font-semibold"
                                >
                                  <RiCheckboxCircleLine className="text-sm text-emerald-500" />
                                  Verify Payment
                                </button>
                              )}
                              {isApproved && (
                                <button
                                  onClick={() => {
                                    refundMutation.mutate(p.id);
                                    setActiveKebabId(null);
                                  }}
                                  className="w-full px-3 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2 font-semibold"
                                >
                                  <RiArrowGoBackLine className="text-sm text-rose-500" />
                                  Refund Payment
                                </button>
                              )}
                              <Link
                                href={`/courses/${p.courseId}`}
                                target="_blank"
                                onClick={() => setActiveKebabId(null)}
                                className="w-full px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center gap-2"
                              >
                                <RiExternalLinkLine className="text-sm text-slate-400" />
                                View Course
                              </Link>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── 6. Pagination Controls ── */}
        <div className="relative flex flex-col sm:flex-row items-center justify-center gap-4 p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 min-h-[58px]">
          <div className="sm:absolute sm:left-4 text-center sm:text-left">
            Showing{" "}
            <span className="font-bold text-slate-800 dark:text-white">
              {totalCount > 0 ? (page - 1) * pageSize + 1 : 0}
            </span>{" "}
            to{" "}
            <span className="font-bold text-slate-800 dark:text-white">
              {Math.min(page * pageSize, totalCount)}
            </span>{" "}
            of{" "}
            <span className="font-bold text-slate-800 dark:text-white">{totalCount}</span> results
          </div>

          <div className="flex items-center justify-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              &lt;
            </button>
            {Array.from({ length: totalPages }).map((_, idx) => {
              const pNum = idx + 1;
              // show first, last, and window around current page
              if (
                pNum === 1 ||
                pNum === totalPages ||
                (pNum >= page - 1 && pNum <= page + 1)
              ) {
                return (
                  <button
                    key={pNum}
                    onClick={() => setPage(pNum)}
                    className={`w-8 h-8 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                      pNum === page
                        ? "bg-[#135C7C] text-white"
                        : "border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {pNum}
                  </button>
                );
              }
              if (pNum === page - 2 || pNum === page + 2) {
                return (
                  <span key={pNum} className="text-slate-400 px-1">
                    ...
                  </span>
                );
              }
              return null;
            })}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              &gt;
            </button>
          </div>
        </div>
      </div>

      {/* ── 7. Payment Details Slide-Over Drawer ── */}
      {drawerPayment && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
            onClick={() => setDrawerPayment(null)}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-md bg-white dark:bg-[#0E1A27] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between overflow-y-auto animate-slide-left">
              {/* Drawer Header */}
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white/90 dark:bg-[#0E1A27]/90 backdrop-blur-sm z-10">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-[#135C7C] dark:text-sky-400 flex items-center justify-center font-bold">
                    <RiShieldCheckLine className="text-lg" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-[#0F172A] dark:text-white leading-tight">
                      Payment Details
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {drawerPayment.id}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setDrawerPayment(null)}
                  className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RiCloseLine className="text-xl" />
                </button>
              </div>

              {/* Drawer Body Content */}
              <div className="p-5 space-y-5 text-xs flex-1">
                {/* Status Alert Banner */}
                {drawerPayment.status?.toLowerCase() === "approved" ||
                drawerPayment.status?.toLowerCase() === "success" ||
                drawerPayment.status?.toLowerCase() === "verified" ? (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 flex items-start gap-2.5 text-emerald-800 dark:text-emerald-300">
                    <RiCheckboxCircleLine className="text-lg text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Payment Verified</p>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400/90 mt-0.5">
                        This payment has been successfully verified. Course enrollment is active.
                      </p>
                    </div>
                  </div>
                ) : drawerPayment.status?.toLowerCase() === "refunded" ? (
                  <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 flex items-start gap-2.5 text-rose-800 dark:text-rose-300">
                    <RiArrowGoBackLine className="text-lg text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Payment Refunded</p>
                      <p className="text-[11px] text-rose-700 dark:text-rose-400/90 mt-0.5">
                        This transaction was refunded and student enrollment access has been revoked.
                      </p>
                    </div>
                  </div>
                ) : drawerPayment.status?.toLowerCase() === "failed" ? (
                  <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 flex items-start gap-2.5 text-rose-800 dark:text-rose-300">
                    <RiCloseCircleLine className="text-lg text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Payment Failed</p>
                      <p className="text-[11px] text-rose-700 dark:text-rose-400/90 mt-0.5">
                        Transaction could not be completed or validation failed at gateway.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 flex items-start gap-2.5 text-amber-800 dark:text-amber-300">
                    <RiTimeLine className="text-lg text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Pending Verification</p>
                      <p className="text-[11px] text-amber-700 dark:text-amber-400/90 mt-0.5">
                        Awaiting administrator verification. Click the button below to approve and grant student access.
                      </p>
                    </div>
                  </div>
                )}

                {/* Student Information Card */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-slate-900/30">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    Student Information
                  </span>
                  <div className="flex items-center gap-3">
                    {drawerPayment.userAvatar ? (
                      <img
                        src={drawerPayment.userAvatar}
                        alt={drawerPayment.userFullName}
                        className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-sky-100 dark:bg-sky-950 text-[#135C7C] dark:text-sky-300 font-extrabold text-sm flex items-center justify-center shrink-0 border border-sky-200/50">
                        {getInitials(drawerPayment.userFullName)}
                      </div>
                    )}
                    <div className="flex flex-col">
                      <span className="font-extrabold text-slate-900 dark:text-white text-sm">
                        {drawerPayment.userFullName || "Student"}
                      </span>
                      <span className="text-slate-500 text-[11px] mt-0.5">
                        {drawerPayment.userEmail}
                      </span>
                      <span className="text-slate-400 text-[11px]">
                        {drawerPayment.phoneNumber || "+8801XXXXXXXXX"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Course Information Card */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-slate-900/30">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    Course Information
                  </span>
                  <div className="flex items-start gap-3">
                    <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shadow-xs">
                      <img
                        src={drawerPayment.courseThumbnail || getCourseThumbnail(drawerPayment.courseTitle)}
                        alt={drawerPayment.courseTitle}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-extrabold text-slate-900 dark:text-white text-sm line-clamp-1">
                        {drawerPayment.courseTitle}
                      </span>
                      <p className="text-slate-500 text-[11px] line-clamp-2 mt-0.5 leading-relaxed">
                        {drawerPayment.courseDescription ||
                          "Learn modern architectural and engineering workflows with VDCBD masterclasses."}
                      </p>
                      <span className="text-xs font-bold text-[#135C7C] dark:text-[#39C2E3] mt-1">
                        Course Fee: {formatCurrency(drawerPayment.coursePrice || drawerPayment.amount)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Payment Information Table */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-slate-900/30">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    Payment Information
                  </span>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500">Transaction ID</span>
                      <div className="flex items-center gap-1.5 font-mono font-bold text-slate-800 dark:text-white">
                        <span>{drawerPayment.transactionId || "N/A"}</span>
                        {drawerPayment.transactionId && (
                          <button
                            onClick={() => handleCopy(drawerPayment.transactionId, "Transaction ID")}
                            className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                          >
                            <RiFileCopyLine className="text-xs" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500">Payment Record ID</span>
                      <div className="flex items-center gap-1.5 font-mono text-slate-600 dark:text-slate-300 text-[11px]">
                        <span>{drawerPayment.id.slice(0, 16)}...</span>
                        <button
                          onClick={() => handleCopy(drawerPayment.id, "Payment Record ID")}
                          className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                        >
                          <RiFileCopyLine className="text-xs" />
                        </button>
                      </div>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500">Amount Paid</span>
                      <span className="font-extrabold text-sm text-[#0F172A] dark:text-white">
                        {formatCurrency(drawerPayment.amount, drawerPayment.currency)}{" "}
                        <span className="text-xs text-slate-400 font-normal">
                          {drawerPayment.currency}
                        </span>
                      </span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500">Payment Method</span>
                      <PaymentMethodBadge method={drawerPayment.paymentMethod} />
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500">Status</span>
                      <span className="font-bold">{drawerPayment.status}</span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500">Transaction Date</span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {formatDateTime(drawerPayment.createdAt).date}{" "}
                        {formatDateTime(drawerPayment.createdAt).time}
                      </span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500">Phone Number</span>
                      <span className="font-mono text-slate-700 dark:text-slate-300">
                        {drawerPayment.phoneNumber || "+8801XXXXXXXXX"}
                      </span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500">Currency</span>
                      <span className="font-mono text-slate-700 dark:text-slate-300">
                        {drawerPayment.currency || "BDT"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Enrollment Information Card */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-slate-900/30">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    Enrollment Information
                  </span>
                  {drawerPayment.isEnrolled ? (
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-2">
                        <RiCheckboxCircleLine className="text-base text-emerald-500" />
                        <span>Student enrolled in this course</span>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-slate-500">Enrolled At</span>
                        <span className="text-slate-700 dark:text-slate-300">
                          {formatDateTime(drawerPayment.enrolledAt).date}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Enrollment Status</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 font-bold text-[10px]">
                          Active
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 text-center">
                      <p className="font-semibold">Not Enrolled Yet</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Course access will be granted automatically once verified.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Drawer Sticky Footer with Authorized Actions */}
              <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0E1A27]/95 backdrop-blur-sm sticky bottom-0 space-y-2">
                {drawerPayment.status?.toLowerCase() === "pending" && (
                  <button
                    onClick={() => approveMutation.mutate(drawerPayment.id)}
                    disabled={approveMutation.isPending}
                    className="w-full py-2.5 rounded-xl bg-[#135C7C] hover:bg-[#0f4b66] text-white text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <RiCheckboxCircleLine className="text-base" />
                    <span>
                      {approveMutation.isPending ? "Verifying..." : "Verify & Enroll Student"}
                    </span>
                  </button>
                )}

                {(drawerPayment.status?.toLowerCase() === "approved" ||
                  drawerPayment.status?.toLowerCase() === "success" ||
                  drawerPayment.status?.toLowerCase() === "verified") && (
                  <button
                    onClick={() => refundMutation.mutate(drawerPayment.id)}
                    disabled={refundMutation.isPending}
                    className="w-full py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 hover:bg-rose-100 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <RiArrowGoBackLine className="text-base" />
                    <span>
                      {refundMutation.isPending ? "Refunding..." : "Refund Payment & Revoke Access"}
                    </span>
                  </button>
                )}

                <Link
                  href={`/courses/${drawerPayment.courseId}`}
                  target="_blank"
                  className="w-full py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-center transition-all flex items-center justify-center gap-1.5"
                >
                  <span>View Course Details</span>
                  <RiExternalLinkLine className="text-xs" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
