"use client";

import * as React from "react";
import { useState, useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { dashboardService } from "@/services/dashboard.service";
import {
  RiGroupLine,
  RiGraduationCapLine,
  RiBankCardLine,
  RiCalendarEventLine,
  RiFileTextLine,
  RiLineChartLine,
  RiUserAddLine,
  RiArrowRightLine,
  RiArrowRightSLine,
  RiTimeLine,
  RiComputerLine,
  RiInformationLine,
  RiRefreshLine,
  RiVidiconLine,
  RiMapPinLine,
} from "react-icons/ri";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

// ── Helper: Format Relative Time ──
function formatRelativeTime(dateString: string): string {
  if (!dateString) return "recently";
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffInSeconds < 60) return "just now";
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? "s" : ""} ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) return `${diffInDays} day${diffInDays > 1 ? "s" : ""} ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ── Helper: Parse Seminar Month & Day ──
function parseSeminarDate(dateText?: string, scheduledAt?: string | null) {
  if (scheduledAt) {
    const d = new Date(scheduledAt);
    if (!isNaN(d.getTime())) {
      return {
        month: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
        day: String(d.getDate()).padStart(2, "0"),
      };
    }
  }
  if (dateText) {
    const match = dateText.match(/(\d+)\s+([A-Za-z]+)|([A-Za-z]+)\s+(\d+)/);
    if (match) {
      const day = String(match[1] || match[4]).padStart(2, "0");
      const month = (match[2] || match[3] || "SEM").slice(0, 3).toUpperCase();
      return { month, day };
    }
  }
  return { month: "SEM", day: "01" };
}

// ── Helper: Get initials from name ──
function getInitials(name?: string): string {
  if (!name) return "ST";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

// ── Native SVG Sparkline Component ──
function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (!data || data.length < 2) {
    return (
      <svg className="w-16 h-7" viewBox="0 0 64 28">
        <path
          d="M 2 20 Q 20 8, 36 18 T 62 10"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.8"
        />
      </svg>
    );
  }

  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const width = 64;
  const height = 28;
  const padding = 3;

  const points = data.map((val, idx) => {
    const x = padding + (idx / (data.length - 1)) * (width - padding * 2);
    const y = height - padding - ((val - min) / range) * (height - padding * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const pathD = `M ${points.join(" L ")}`;

  return (
    <svg className="w-16 h-7 overflow-visible" viewBox={`0 0 ${width} ${height}`}>
      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [visitorDays, setVisitorDays] = useState(30);
  const [registrationDays, setRegistrationDays] = useState(30);

  // Today's Formatted Date
  const formattedToday = useMemo(() => {
    const now = new Date();
    return now.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, []);

  const adminGreetingName = user?.fullName ? user.fullName.split(" ")[0] : "Admin";

  // ── Queries ──
  const {
    data: summaryRes,
    isLoading: summaryLoading,
    isError: summaryError,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ["admin-dashboard-summary"],
    queryFn: () => dashboardService.getSummary(),
    staleTime: 30000,
  });

  const {
    data: registrationsRes,
    isLoading: registrationsLoading,
  } = useQuery({
    queryKey: ["admin-dashboard-registrations", registrationDays],
    queryFn: () => dashboardService.getRegistrationAnalytics(registrationDays),
    staleTime: 30000,
  });

  const summary = summaryRes?.data;
  const registrationData = registrationsRes?.data || [];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* ── 1. Welcome & Date Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#0F172A] dark:text-white tracking-tight leading-snug">
            Welcome back, {adminGreetingName}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Here&apos;s what&apos;s happening with VDCBD today.
          </p>
        </div>

        {/* Date Display Badge */}
        <div className="flex items-center gap-3 bg-white dark:bg-[#0D1622] border border-slate-200/80 dark:border-slate-800 rounded-2xl px-4 py-2.5 shadow-xs shrink-0 self-start sm:self-auto">
          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
            <RiCalendarEventLine className="text-lg" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white leading-tight">
              {formattedToday}
            </span>
            <span className="text-[11px] text-slate-400 font-medium leading-tight mt-0.5">
              Have a productive day!
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. Hero Construction Banner ── */}
      <div className="relative rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0D1622] overflow-hidden shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch min-h-[170px] sm:min-h-[190px]">
          {/* Banner Left Copy */}
          <div className="md:col-span-7 lg:col-span-8 p-6 sm:p-8 flex flex-col justify-center bg-gradient-to-r from-[#DFF1F7] via-[#EAF5FA] to-white dark:from-[#0B1E2E] dark:via-[#0E2538] dark:to-[#0D1622] z-10">
            <span className="text-[10px] sm:text-xs font-mono font-bold uppercase tracking-widest text-[#0E7490] dark:text-[#38BDF8] mb-1.5">
              BUILDING A BETTER TOMORROW
            </span>
            <h2 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold text-[#0F172A] dark:text-white leading-tight tracking-tight">
              Manage. Grow. Make an Impact.
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2 max-w-xl">
              Keep your content, courses, projects and community in one place.
              Together we build knowledge, spaces and opportunities.
            </p>
          </div>

          {/* Banner Right Architectural Photo */}
          <div className="md:col-span-5 lg:col-span-4 relative min-h-[140px] md:min-h-full overflow-hidden bg-slate-100 dark:bg-slate-800">
            <img
              src="https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=900&auto=format&fit=crop&q=80"
              alt="Modern VDCBD Construction & Architecture"
              className="w-full h-full object-cover object-center absolute inset-0 transition-transform duration-700 hover:scale-105"
            />
            {/* Soft left gradient fade on desktop to blend with text card */}
            <div className="hidden md:block absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-white dark:from-[#0D1622] to-transparent pointer-events-none" />
          </div>
        </div>
      </div>

      {/* ── 3. Five KPI Cards ── */}
      {summaryLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-[#0D1622] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs animate-pulse space-y-4"
            >
              <div className="flex justify-between items-center">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="w-12 h-4 rounded bg-slate-100 dark:bg-slate-800" />
              </div>
              <div className="space-y-1.5">
                <div className="w-16 h-7 rounded bg-slate-100 dark:bg-slate-800" />
                <div className="w-24 h-3 rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : summaryError ? (
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800 rounded-2xl p-4 flex items-center justify-between text-xs text-rose-700 dark:text-rose-300">
          <span>Failed to load live summary metrics from backend.</span>
          <button
            type="button"
            onClick={() => refetchSummary()}
            className="flex items-center gap-1 font-bold underline cursor-pointer"
          >
            <RiRefreshLine /> Retry
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {/* Card 1: Total Users */}
          <div className="bg-white dark:bg-[#0D1622] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-[#0284C7]/30 transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <RiGroupLine className="text-xl" />
              </div>
              {summary?.userGrowthRate != null ? (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 font-mono">
                  ↗ +{summary.userGrowthRate}%
                </span>
              ) : (
                <span className="text-[10px] font-mono text-slate-400">Live</span>
              )}
            </div>
            <div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight">
                    {summary?.totalUsers?.toLocaleString() ?? 0}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    Total Users
                  </div>
                </div>
                <Sparkline data={summary?.userSparkline || []} color="#0284C7" />
              </div>
            </div>
          </div>

          {/* Card 2: Total Courses */}
          <div className="bg-white dark:bg-[#0D1622] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-rose-500/30 transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-500 dark:text-rose-400 flex items-center justify-center">
                <RiGraduationCapLine className="text-xl" />
              </div>
              {summary?.courseGrowthRate != null ? (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 font-mono">
                  ↗ +{summary.courseGrowthRate}%
                </span>
              ) : (
                <span className="text-[10px] font-mono text-slate-400">Live</span>
              )}
            </div>
            <div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight">
                    {summary?.totalCourses?.toLocaleString() ?? 0}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    Total Courses
                  </div>
                </div>
                <Sparkline data={summary?.courseSparkline || []} color="#F43F5E" />
              </div>
            </div>
          </div>

          {/* Card 3: Total Enrollments */}
          <div className="bg-white dark:bg-[#0D1622] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-cyan-500/30 transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                <RiBankCardLine className="text-xl" />
              </div>
              {summary?.enrollmentGrowthRate != null ? (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 font-mono">
                  ↗ +{summary.enrollmentGrowthRate}%
                </span>
              ) : (
                <span className="text-[10px] font-mono text-slate-400">Live</span>
              )}
            </div>
            <div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight">
                    {summary?.totalEnrollments?.toLocaleString() ?? 0}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    Total Enrollments
                  </div>
                </div>
                <Sparkline data={summary?.enrollmentSparkline || []} color="#06B6D4" />
              </div>
            </div>
          </div>

          {/* Card 4: Upcoming Seminars */}
          <div className="bg-white dark:bg-[#0D1622] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-emerald-500/30 transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <RiCalendarEventLine className="text-xl" />
              </div>
              {summary?.seminarGrowthRate != null ? (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 font-mono">
                  ↗ +{summary.seminarGrowthRate}%
                </span>
              ) : (
                <span className="text-[10px] font-mono text-slate-400">Live</span>
              )}
            </div>
            <div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight">
                    {summary?.upcomingSeminarsCount?.toLocaleString() ?? 0}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    Upcoming Seminars
                  </div>
                </div>
                <Sparkline data={summary?.seminarSparkline || []} color="#10B981" />
              </div>
            </div>
          </div>

          {/* Card 5: Total Blog Posts */}
          <div className="bg-white dark:bg-[#0D1622] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-red-500/30 transition-all">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-500 dark:text-red-400 flex items-center justify-center">
                <RiFileTextLine className="text-xl" />
              </div>
              {summary?.blogGrowthRate != null ? (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 font-mono">
                  ↗ +{summary.blogGrowthRate}%
                </span>
              ) : (
                <span className="text-[10px] font-mono text-slate-400">Live</span>
              )}
            </div>
            <div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight">
                    {summary?.totalBlogPosts?.toLocaleString() ?? 0}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                    Total Blog Posts
                  </div>
                </div>
                <Sparkline data={summary?.blogSparkline || []} color="#EF4444" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 4. Middle Row: Two Analytics Panels ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Panel A: Website Visitors (Left - 7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0D1622] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <RiLineChartLine className="text-lg" />
              </div>
              <div>
                <h3 className="font-heading text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                  Website Visitors
                </h3>
                <p className="text-xs text-slate-400 font-normal">
                  Last {visitorDays} days overview
                </p>
              </div>
            </div>

            <select
              value={visitorDays}
              onChange={(e) => setVisitorDays(Number(e.target.value))}
              className="text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#135C7C]"
            >
              <option value={30}>Last 30 days</option>
              <option value={7}>Last 7 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </div>

          {/* Genuine Visitor Provider Status (Transparent & Faithful to Reference Layout) */}
          <div className="relative h-[230px] rounded-xl bg-slate-50/50 dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800 p-4 flex flex-col items-center justify-center text-center">
            {/* Background Chart Silhouette to maintain exact visual balance */}
            <svg
              className="absolute inset-0 w-full h-full opacity-15 pointer-events-none p-4"
              viewBox="0 0 500 180"
              preserveAspectRatio="none"
            >
              <path
                d="M 10 140 Q 60 70, 120 110 T 240 60 T 360 90 T 490 30"
                fill="none"
                stroke="#0284C7"
                strokeWidth="4"
              />
              <path
                d="M 10 140 Q 60 70, 120 110 T 240 60 T 360 90 T 490 30 L 490 180 L 10 180 Z"
                fill="#0284C7"
                opacity="0.2"
              />
            </svg>

            <div className="relative z-10 max-w-sm space-y-2">
              <div className="w-10 h-10 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 mx-auto flex items-center justify-center">
                <RiInformationLine className="text-xl" />
              </div>
              <h4 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white">
                Visitor Analytics Provider Not Configured
              </h4>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-normal">
                Traffic tracking requires integrating an external analytics script (such as Google Analytics 4 or Plausible). Connect a provider to view live visitor trajectories.
              </p>
            </div>
          </div>
        </div>

        {/* Panel B: User Registrations (Right - 5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0D1622] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <RiUserAddLine className="text-lg" />
              </div>
              <div>
                <h3 className="font-heading text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                  User Registrations
                </h3>
                <p className="text-xs text-slate-400 font-normal">
                  New users in the last {registrationDays} days
                </p>
              </div>
            </div>

            <select
              value={registrationDays}
              onChange={(e) => setRegistrationDays(Number(e.target.value))}
              className="text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#135C7C]"
            >
              <option value={30}>Last 30 days</option>
              <option value={7}>Last 7 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </div>

          {/* Real Bar Chart backed by Backend Database */}
          <div className="h-[230px] w-full">
            {registrationsLoading ? (
              <div className="w-full h-full rounded-xl bg-slate-50 dark:bg-slate-900/40 animate-pulse flex items-end justify-center gap-2 p-6">
                {[40, 60, 30, 80, 50, 90, 70].map((h, i) => (
                  <div
                    key={i}
                    style={{ height: `${h}%` }}
                    className="w-4 bg-slate-200 dark:bg-slate-800 rounded-t"
                  />
                ))}
              </div>
            ) : registrationData.length === 0 ? (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 font-mono">
                No user registrations recorded in this period.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={registrationData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#94A3B8" }}
                    interval={Math.ceil(registrationData.length / 5)}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#94A3B8" }}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0F172A",
                      border: "none",
                      borderRadius: "12px",
                      fontSize: "12px",
                      color: "#FFFFFF",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                    }}
                    cursor={{ fill: "rgba(56, 189, 248, 0.08)" }}
                  />
                  <Bar
                    dataKey="count"
                    name="Registrations"
                    fill="#38BDF8"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* ── 5. Bottom Row: Three Data Panels ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Panel 1: Recent Enrollments */}
        <div className="bg-white dark:bg-[#0D1622] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800/80 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                  <RiGraduationCapLine className="text-base" />
                </span>
                <h3 className="font-heading text-sm font-bold text-[#0F172A] dark:text-white">
                  Recent Enrollments
                </h3>
              </div>
              <Link
                href="/admin/courses"
                className="text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 flex items-center gap-1 transition-colors"
              >
                View All <RiArrowRightLine className="text-xs" />
              </Link>
            </div>

            <div className="space-y-3">
              {summaryLoading ? (
                [1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-3 animate-pulse">
                    <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 w-1/2 bg-slate-100 dark:bg-slate-800 rounded" />
                      <div className="h-2.5 w-3/4 bg-slate-100 dark:bg-slate-800 rounded" />
                    </div>
                  </div>
                ))
              ) : summary?.recentEnrollments && summary.recentEnrollments.length > 0 ? (
                summary.recentEnrollments.map((enr) => (
                  <div
                    key={enr.id}
                    className="flex items-center justify-between gap-3 p-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {enr.studentAvatar ? (
                        <img
                          src={enr.studentAvatar}
                          alt={enr.studentName}
                          className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center shrink-0">
                          {getInitials(enr.studentName)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white truncate">
                          {enr.studentName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {enr.courseTitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 shrink-0 whitespace-nowrap">
                      <RiComputerLine className="text-sm text-slate-400" />
                      <span>{formatRelativeTime(enr.enrolledAt)}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-xs text-slate-400">
                  No student enrollments yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Panel 2: Recent Payments */}
        <div className="bg-white dark:bg-[#0D1622] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800/80 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                  <RiBankCardLine className="text-base" />
                </span>
                <h3 className="font-heading text-sm font-bold text-[#0F172A] dark:text-white">
                  Recent Payments
                </h3>
              </div>
              <Link
                href="/admin/payments"
                className="text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 flex items-center gap-1 transition-colors"
              >
                View All <RiArrowRightLine className="text-xs" />
              </Link>
            </div>

            <div className="space-y-3">
              {summaryLoading ? (
                [1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-3 animate-pulse">
                    <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 w-1/2 bg-slate-100 dark:bg-slate-800 rounded" />
                      <div className="h-2.5 w-3/4 bg-slate-100 dark:bg-slate-800 rounded" />
                    </div>
                  </div>
                ))
              ) : summary?.recentPayments && summary.recentPayments.length > 0 ? (
                summary.recentPayments.map((p, idx) => {
                  const isVerified =
                    p.status.toLowerCase() === "verified" ||
                    p.status.toLowerCase() === "success" ||
                    p.status.toLowerCase() === "approved";
                  const isPending =
                    p.status.toLowerCase() === "pending" ||
                    p.status.toLowerCase() === "submitted";

                  // Pastel icon backgrounds
                  const iconBgs = [
                    "bg-sky-50 text-sky-600",
                    "bg-purple-50 text-purple-600",
                    "bg-amber-50 text-amber-600",
                    "bg-emerald-50 text-emerald-600",
                    "bg-rose-50 text-rose-600",
                  ];
                  const iconStyle = iconBgs[idx % iconBgs.length];

                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 p-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-full ${iconStyle} font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs`}
                        >
                          <RiBankCardLine className="text-sm" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white truncate">
                            {p.customerName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {p.courseTitle}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="text-xs font-bold font-mono text-[#0F172A] dark:text-white">
                            ৳{p.amount.toLocaleString()}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                              isVerified
                                ? "bg-emerald-50 text-emerald-600 border border-emerald-200/80"
                                : isPending
                                ? "bg-amber-50 text-amber-600 border border-amber-200/80"
                                : "bg-rose-50 text-rose-600 border border-rose-200/80"
                            }`}
                          >
                            {isVerified ? "Verified" : isPending ? "Pending" : "Failed"}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {formatRelativeTime(p.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-8 text-center text-xs text-slate-400">
                  No payment records yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Panel 3: Upcoming Seminars */}
        <div className="bg-white dark:bg-[#0D1622] rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800/80 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <RiCalendarEventLine className="text-base" />
                </span>
                <h3 className="font-heading text-sm font-bold text-[#0F172A] dark:text-white">
                  Upcoming Seminars
                </h3>
              </div>
              <Link
                href="/admin/seminars"
                className="text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 flex items-center gap-1 transition-colors"
              >
                View All <RiArrowRightLine className="text-xs" />
              </Link>
            </div>

            <div className="space-y-3.5">
              {summaryLoading ? (
                [1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3 animate-pulse">
                    <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 w-3/4 bg-slate-100 dark:bg-slate-800 rounded" />
                      <div className="h-2.5 w-1/2 bg-slate-100 dark:bg-slate-800 rounded" />
                    </div>
                  </div>
                ))
              ) : summary?.upcomingSeminars && summary.upcomingSeminars.length > 0 ? (
                summary.upcomingSeminars.map((sem, idx) => {
                  const dateInfo = parseSeminarDate(sem.dateText, sem.scheduledAt);
                  const fallbackImgs = [
                    "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=200&auto=format&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=200&auto=format&fit=crop&q=80",
                    "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=200&auto=format&fit=crop&q=80",
                  ];
                  const imgSrc = sem.imageUrl || fallbackImgs[idx % fallbackImgs.length];

                  return (
                    <div
                      key={sem.id}
                      className="group flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Thumbnail & Date Badge */}
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100">
                          <img
                            src={imgSrc}
                            alt={sem.title}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {/* Calendar Day Pill */}
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center shrink-0 border border-slate-200/60 dark:border-slate-700 leading-none">
                          <span className="text-[9px] font-bold text-rose-500 uppercase font-mono">
                            {dateInfo.month}
                          </span>
                          <span className="text-sm font-extrabold text-[#0F172A] dark:text-white font-mono mt-0.5">
                            {dateInfo.day}
                          </span>
                        </div>

                        {/* Title & Metadata */}
                        <div className="min-w-0">
                          <h4 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white truncate group-hover:text-sky-600 transition-colors">
                            {sem.title}
                          </h4>
                          <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            <span className="flex items-center gap-1">
                              <RiTimeLine className="text-slate-400" />
                              {sem.timeText || "10:00 AM"}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1 truncate">
                              {sem.location.toLowerCase().includes("online") ? (
                                <>
                                  <RiVidiconLine className="text-slate-400" />
                                  Online (Zoom)
                                </>
                              ) : (
                                <>
                                  <RiMapPinLine className="text-slate-400" />
                                  {sem.location}
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <RiArrowRightSLine className="text-slate-400 group-hover:text-[#0F172A] dark:group-hover:text-white text-lg shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  );
                })
              ) : (
                <div className="py-8 text-center text-xs text-slate-400">
                  No upcoming seminars scheduled.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
