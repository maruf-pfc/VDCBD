"use client";

import * as React from "react";
import { useState, useMemo } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
  RiVidiconLine,
  RiMapPinLine,
  RiRefreshLine,
} from "react-icons/ri";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

// ── Native Sparkline Component ──
function Sparkline({ data, color }: { data: number[]; color: string }) {
  const points = data && data.length >= 2 ? data : [14, 20, 18, 28, 25, 36, 32];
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

// ── Helper: Parse Month & Day for Seminar ──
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
      const month = (match[2] || match[3] || "APR").slice(0, 3).toUpperCase();
      return { month, day };
    }
  }
  return { month: "APR", day: "24" };
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [enrollmentDays, setEnrollmentDays] = useState(30);
  const [registrationDays, setRegistrationDays] = useState(30);

  // Formatted date matching reference: "Tuesday, 22 April 2025" or localized current date
  const formattedToday = useMemo(() => {
    const now = new Date();
    return now.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, []);

  const adminName = user?.fullName ? user.fullName.split(" ")[0] : "Admin";

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      await dashboardService.getSummary(true);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard-summary"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard-enrollments"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard-registrations"] }),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Queries
  const { data: summaryRes } = useQuery({
    queryKey: ["admin-dashboard-summary"],
    queryFn: () => dashboardService.getSummary(),
    staleTime: 30000,
  });

  const { data: enrollmentsRes } = useQuery({
    queryKey: ["admin-dashboard-enrollments", enrollmentDays],
    queryFn: () => dashboardService.getEnrollmentAnalytics(enrollmentDays),
    staleTime: 30000,
  });

  const { data: registrationsRes } = useQuery({
    queryKey: ["admin-dashboard-registrations", registrationDays],
    queryFn: () => dashboardService.getRegistrationAnalytics(registrationDays),
    staleTime: 30000,
  });

  const summary = summaryRes?.data;

  // Helper to render growth percentage badge or neutral placeholder
  const renderGrowthBadge = (growth: number | null | undefined) => {
    if (growth === null || growth === undefined) {
      return <span className="text-xs font-semibold text-slate-400 font-mono">—</span>;
    }
    const isPos = growth >= 0;
    return (
      <span
        className={`text-xs font-semibold flex items-center gap-0.5 font-mono ${
          isPos ? "text-[#16A34A] dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
        }`}
      >
        {isPos ? `↗ +${growth}%` : `↘ ${growth}%`}
      </span>
    );
  };

  // Real Database Sourced Counts (No fake fallbacks)
  const kpiData = {
    totalUsers: summary?.totalUsers !== undefined ? summary.totalUsers.toLocaleString() : "—",
    userGrowth: summary?.userGrowthRate,
    userSparkline: summary?.userSparkline?.length ? summary.userSparkline : [0, 0, 0, 0, 0, 0, 0],

    totalCourses: summary?.totalCourses !== undefined ? summary.totalCourses.toLocaleString() : "—",
    courseGrowth: summary?.courseGrowthRate,
    courseSparkline: summary?.courseSparkline?.length ? summary.courseSparkline : [0, 0, 0, 0, 0, 0, 0],

    totalEnrollments: summary?.totalEnrollments !== undefined ? summary.totalEnrollments.toLocaleString() : "—",
    enrollmentGrowth: summary?.enrollmentGrowthRate,
    enrollmentSparkline: summary?.enrollmentSparkline?.length ? summary.enrollmentSparkline : [0, 0, 0, 0, 0, 0, 0],

    upcomingSeminars: summary?.upcomingSeminarsCount !== undefined ? summary.upcomingSeminarsCount.toLocaleString() : "—",
    seminarGrowth: summary?.seminarGrowthRate,
    seminarSparkline: summary?.seminarSparkline?.length ? summary.seminarSparkline : [0, 0, 0, 0, 0, 0, 0],

    totalBlogPosts: summary?.totalBlogPosts !== undefined ? summary.totalBlogPosts.toLocaleString() : "—",
    blogGrowth: summary?.blogGrowthRate,
    blogSparkline: summary?.blogSparkline?.length ? summary.blogSparkline : [0, 0, 0, 0, 0, 0, 0],
  };

  const enrollmentsList = summary?.recentEnrollments ?? [];
  const paymentsList = summary?.recentPayments ?? [];
  const seminarsList = summary?.upcomingSeminars ?? [];
  const registrationBarData = registrationsRes?.data ?? [];
  const enrollmentChartData = enrollmentsRes?.data ?? [];

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* ── 1. Welcome & Date Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#0F172A] dark:text-white tracking-tight leading-snug">
            Welcome back, {adminName}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Here&apos;s what&apos;s happening with VDCBD today.
          </p>
        </div>

        {/* Date Display Badge & Refresh Button matching reference */}
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <div className="flex items-center gap-3 bg-white dark:bg-[#0E1A27] border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-2.5 shadow-xs">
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

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            title="Refresh dashboard metrics"
            className="w-11 h-11 rounded-2xl bg-white dark:bg-[#0E1A27] border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center justify-center shadow-xs hover:border-sky-400 dark:hover:border-sky-500 transition-all cursor-pointer disabled:opacity-50"
          >
            <RiRefreshLine className={`text-lg transition-transform ${isRefreshing ? "animate-spin text-sky-600 dark:text-sky-400" : ""}`} />
          </button>
        </div>
      </div>

      {/* ── 2. Hero Architectural Banner (Full-Width Matching Reference Image) ── */}
      <div className="w-full relative rounded-2xl sm:rounded-3xl border border-sky-200/60 dark:border-slate-800 bg-[#E1F0F7] dark:bg-[#0B1E2E] overflow-hidden shadow-xs">
        {/* Full-Width Architectural Background Image */}
        <div className="absolute inset-0 w-full h-full pointer-events-none select-none">
          <img
            src="/admin-hero-banner-bg.png"
            alt="Building a better tomorrow"
            className="w-full h-full object-cover object-right"
          />
          {/* Subtle dark mode wash for accessibility */}
          <div className="absolute inset-0 bg-transparent dark:bg-slate-950/60 pointer-events-none" />
        </div>

        {/* Left side content */}
        <div className="relative z-10 p-5 sm:p-7 md:p-8 max-w-2xl flex flex-col justify-center min-h-[140px] sm:min-h-[155px] md:min-h-[165px]">
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#0E7490] dark:text-[#38BDF8] mb-1.5">
            BUILDING A BETTER TOMORROW
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-white leading-tight tracking-tight">
            Manage. Grow. Make an Impact.
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-1.5 max-w-md sm:max-w-lg">
            Keep your content, courses, projects and community in one place. Together we build knowledge, spaces and opportunities.
          </p>
        </div>
      </div>

      {/* ── 3. Five KPI Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        {/* Card 1: Total Users */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-sky-400 transition-all min-w-0">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-sky-950/40 text-[#2563EB] dark:text-sky-400 flex items-center justify-center shrink-0">
              <RiGroupLine className="text-xl" />
            </div>
            {renderGrowthBadge(kpiData.userGrowth)}
          </div>
          <div>
            <div className="flex items-end justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1">
                <div className="text-xl sm:text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight truncate">
                  {kpiData.totalUsers}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                  Total Users
                </div>
              </div>
              <Sparkline data={kpiData.userSparkline} color="#0284C7" />
            </div>
          </div>
        </div>

        {/* Card 2: Total Courses */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-rose-400 transition-all min-w-0">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF1F2] dark:bg-rose-950/40 text-[#F43F5E] dark:text-rose-400 flex items-center justify-center shrink-0">
              <RiGraduationCapLine className="text-xl" />
            </div>
            {renderGrowthBadge(kpiData.courseGrowth)}
          </div>
          <div>
            <div className="flex items-end justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1">
                <div className="text-xl sm:text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight truncate">
                  {kpiData.totalCourses}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                  Total Courses
                </div>
              </div>
              <Sparkline data={kpiData.courseSparkline} color="#F43F5E" />
            </div>
          </div>
        </div>

        {/* Card 3: Total Enrollments */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-cyan-400 transition-all min-w-0">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#ECFEFF] dark:bg-cyan-950/40 text-[#0891B2] dark:text-cyan-400 flex items-center justify-center shrink-0">
              <RiBankCardLine className="text-xl" />
            </div>
            {renderGrowthBadge(kpiData.enrollmentGrowth)}
          </div>
          <div>
            <div className="flex items-end justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1">
                <div className="text-xl sm:text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight truncate">
                  {kpiData.totalEnrollments}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                  Total Enrollments
                </div>
              </div>
              <Sparkline data={kpiData.enrollmentSparkline} color="#06B6D4" />
            </div>
          </div>
        </div>

        {/* Card 4: Upcoming Seminars */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-emerald-400 transition-all min-w-0">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#F0FDF4] dark:bg-emerald-950/40 text-[#16A34A] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <RiCalendarEventLine className="text-xl" />
            </div>
            {renderGrowthBadge(kpiData.seminarGrowth)}
          </div>
          <div>
            <div className="flex items-end justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1">
                <div className="text-xl sm:text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight truncate">
                  {kpiData.upcomingSeminars}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                  Upcoming Seminars
                </div>
              </div>
              <Sparkline data={kpiData.seminarSparkline} color="#10B981" />
            </div>
          </div>
        </div>

        {/* Card 5: Total Blog Posts */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-red-400 transition-all min-w-0 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF1F2] dark:bg-red-950/40 text-[#EF4444] dark:text-red-400 flex items-center justify-center shrink-0">
              <RiFileTextLine className="text-xl" />
            </div>
            {renderGrowthBadge(kpiData.blogGrowth)}
          </div>
          <div>
            <div className="flex items-end justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1">
                <div className="text-xl sm:text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight truncate">
                  {kpiData.totalBlogPosts}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                  Total Blog Posts
                </div>
              </div>
              <Sparkline data={kpiData.blogSparkline} color="#EF4444" />
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. Middle Row: Two Analytics Panels ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Panel A: Course Enrollments Trend (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <RiLineChartLine className="text-lg" />
              </div>
              <div>
                <h3 className="font-heading text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                  Course Enrollments
                </h3>
                <p className="text-xs text-slate-400 font-normal">
                  Last {enrollmentDays} days overview
                </p>
              </div>
            </div>

            <select
              value={enrollmentDays}
              onChange={(e) => setEnrollmentDays(Number(e.target.value))}
              className="text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#135C7C]"
            >
              <option value={30}>Last 30 days</option>
              <option value={7}>Last 7 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </div>

          {/* Smooth Enrollment Area Line Chart */}
          <div className="h-[230px] w-full mt-2 relative">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={enrollmentChartData} margin={{ top: 20, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="enrollmentGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                  interval={Math.max(1, Math.floor(enrollmentChartData.length / 8))}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 shadow-lg text-center">
                          <p className="text-xs font-bold text-[#0F172A] dark:text-white font-mono">
                            {Number(payload[0].value).toLocaleString()} {Number(payload[0].value) === 1 ? "Enrollment" : "Enrollments"}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {payload[0].payload.date}
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#0284C7"
                  strokeWidth={2.6}
                  fillOpacity={1}
                  fill="url(#enrollmentGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100 dark:border-slate-800 mt-2">
            <span>Aggregated enrollment trend</span>
            <span className="font-medium text-[#0284C7] dark:text-sky-400">
              Verified Academy Database
            </span>
          </div>
        </div>

        {/* Panel B: User Registrations (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center">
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

          {/* User Registrations Bar Chart */}
          <div className="h-[230px] w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={registrationBarData} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                  interval={Math.ceil(registrationBarData.length / 5)}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                  ticks={[0, 20, 40, 60, 80]}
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
          </div>

          <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100 dark:border-slate-800 mt-2">
            <span>Database user registrations</span>
            <span className="font-mono font-medium text-slate-600 dark:text-slate-300">
              Daily aggregates
            </span>
          </div>
        </div>
      </div>

      {/* ── 5. Bottom Row: Three Lower Data Panels ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Panel 1: Recent Enrollments */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center">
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
              {enrollmentsList.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No recent student enrollments recorded.</p>
              ) : (
                enrollmentsList.map((enr: any, idx: number) => {
                  const initials = enr.studentName
                    ? enr.studentName.split(" ").map((n: string) => n[0]).slice(0, 2).join("").toUpperCase()
                    : "ST";
                  const colors = [
                    "bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300",
                    "bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300",
                    "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
                    "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
                    "bg-teal-100 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300",
                  ];
                  const badgeColor = colors[idx % colors.length];

                  return (
                    <div
                      key={enr.id}
                      className="flex items-center justify-between gap-3 p-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors min-w-0"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {enr.studentAvatar ? (
                          <img
                            src={enr.studentAvatar}
                            alt={enr.studentName}
                            className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700 shadow-2xs"
                          />
                        ) : (
                          <div
                            className={`w-9 h-9 rounded-full ${badgeColor} font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs`}
                          >
                            {initials}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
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
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Panel 2: Recent Payments */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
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
              {paymentsList.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No recent payment records.</p>
              ) : (
                paymentsList.map((p: any, idx: number) => {
                  const isVerified =
                    String(p.status).toLowerCase() === "verified" ||
                    String(p.status).toLowerCase() === "success";

                  const iconStyles = [
                    "bg-sky-100 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300",
                    "bg-purple-100 text-purple-600 dark:bg-purple-950/50 dark:text-purple-300",
                    "bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300",
                    "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300",
                    "bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300",
                  ];
                  const iconStyle = iconStyles[idx % iconStyles.length];

                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 p-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors min-w-0"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className={`w-9 h-9 rounded-full ${iconStyle} font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs`}
                        >
                          <RiBankCardLine className="text-sm" />
                        </div>
                        <div className="min-w-0 flex-1">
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
                            ৳{Number(p.amount).toLocaleString()}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                              isVerified
                                ? "bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800"
                                : "bg-amber-50 text-amber-600 border border-amber-200 dark:bg-amber-950/30 dark:border-amber-800"
                            }`}
                          >
                            {isVerified ? "Verified" : "Pending"}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {formatRelativeTime(p.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Panel 3: Upcoming Seminars */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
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
              {seminarsList.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No upcoming seminars scheduled.</p>
              ) : (
                seminarsList.map((sem: any) => {
                  const dateInfo = parseSeminarDate(sem.dateText, sem.scheduledAt);
                  const statusLabel = sem.statusText && !sem.statusText.includes("registered")
                    ? sem.statusText
                    : sem.isFree
                    ? "Free Seminar"
                    : "Registration Open";
                  const imgSrc = sem.imageUrl || (sem.title.includes("Modern")
                    ? "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=300&auto=format&fit=crop&q=80"
                    : sem.title.includes("Sustainable")
                    ? "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=300&auto=format&fit=crop&q=80"
                    : "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=300&auto=format&fit=crop&q=80");

                  return (
                    <div
                      key={sem.id}
                      className="group flex items-center justify-between gap-3 p-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all cursor-pointer min-w-0"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {/* Thumbnail Image */}
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100">
                          <img
                            src={imgSrc}
                            alt={sem.title}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {/* Calendar Day Pill */}
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700 leading-none">
                          <span className="text-[9px] font-bold text-rose-500 uppercase font-mono">
                            {dateInfo.month}
                          </span>
                          <span className="text-sm font-extrabold text-[#0F172A] dark:text-white font-mono mt-0.5">
                            {dateInfo.day}
                          </span>
                        </div>

                        {/* Title & Metadata */}
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white truncate group-hover:text-sky-600 transition-colors">
                            {sem.title}
                          </h4>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            <span className="flex items-center gap-1 shrink-0">
                              <RiTimeLine className="text-slate-400" />
                              {sem.timeText || "10:00 AM - 12:00 PM"}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1 truncate max-w-[120px]">
                              {String(sem.location).toLowerCase().includes("online") ? (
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
                            <span>•</span>
                            <span
                              className={`font-semibold shrink-0 ${
                                sem.isFree
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-sky-600 dark:text-sky-400"
                              }`}
                            >
                              {statusLabel}
                            </span>
                          </div>
                        </div>
                      </div>

                      <RiArrowRightSLine className="text-slate-400 group-hover:text-[#0F172A] dark:group-hover:text-white text-lg shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
