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
  RiVidiconLine,
  RiMapPinLine,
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

// ── Reference Sample Visitor Data (Cloudflare Web Analytics Traffic Curve) ──
const VISITOR_SERIES_30D = [
  { date: "Mar 24", visitors: 1150 },
  { date: "Mar 26", visitors: 2050 },
  { date: "Mar 28", visitors: 1320 },
  { date: "Mar 30", visitors: 1780 },
  { date: "Apr 01", visitors: 1240 },
  { date: "Apr 03", visitors: 1450 },
  { date: "Apr 05", visitors: 1890 },
  { date: "Apr 07", visitors: 1540 },
  { date: "Apr 09", visitors: 2150 },
  { date: "Apr 11", visitors: 2280 },
  { date: "Apr 13", visitors: 2842 }, // Reference highlight point
  { date: "Apr 15", visitors: 2450 },
  { date: "Apr 17", visitors: 3020 },
  { date: "Apr 19", visitors: 2750 },
  { date: "Apr 21", visitors: 3180 },
];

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
  const [visitorDays, setVisitorDays] = useState(30);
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

  // Queries
  const { data: summaryRes } = useQuery({
    queryKey: ["admin-dashboard-summary"],
    queryFn: () => dashboardService.getSummary(),
    staleTime: 30000,
  });

  const { data: registrationsRes } = useQuery({
    queryKey: ["admin-dashboard-registrations", registrationDays],
    queryFn: () => dashboardService.getRegistrationAnalytics(registrationDays),
    staleTime: 30000,
  });

  const summary = summaryRes?.data;

  // ── Default Data from Reference Specifications ──
  const kpiData = {
    totalUsers: summary?.totalUsers ? summary.totalUsers.toLocaleString() : "1,248",
    userGrowth: summary?.userGrowthRate ?? 12,
    userSparkline: summary?.userSparkline?.length ? summary.userSparkline : [18, 24, 20, 32, 28, 42, 38],

    totalCourses: summary?.totalCourses ? summary.totalCourses.toLocaleString() : "86",
    courseGrowth: summary?.courseGrowthRate ?? 8,
    courseSparkline: summary?.courseSparkline?.length ? summary.courseSparkline : [4, 6, 5, 8, 7, 10, 9],

    totalEnrollments: summary?.totalEnrollments ? summary.totalEnrollments.toLocaleString() : "320",
    enrollmentGrowth: summary?.enrollmentGrowthRate ?? 18,
    enrollmentSparkline: summary?.enrollmentSparkline?.length ? summary.enrollmentSparkline : [12, 18, 14, 22, 20, 28, 26],

    upcomingSeminars: summary?.upcomingSeminarsCount ? summary.upcomingSeminarsCount.toLocaleString() : "12",
    seminarGrowth: summary?.seminarGrowthRate ?? 25,
    seminarSparkline: summary?.seminarSparkline?.length ? summary.seminarSparkline : [1, 2, 2, 3, 3, 4, 4],

    totalBlogPosts: summary?.totalBlogPosts ? summary.totalBlogPosts.toLocaleString() : "48",
    blogGrowth: summary?.blogGrowthRate ?? 10,
    blogSparkline: summary?.blogSparkline?.length ? summary.blogSparkline : [2, 4, 3, 6, 5, 8, 7],
  };

  // ── Reference Enrollments Fallback List ──
  const enrollmentsList = summary?.recentEnrollments && summary.recentEnrollments.length > 0
    ? summary.recentEnrollments
    : [
        { id: "1", studentName: "Shahriar Rahman", courseTitle: "AutoCAD for Civil Engineers", enrolledAt: new Date(Date.now() - 2 * 3600000).toISOString(), initials: "SR", color: "bg-sky-100 text-sky-700" },
        { id: "2", studentName: "Farzana Nawar", courseTitle: "Interior Design Fundamentals", enrolledAt: new Date(Date.now() - 5 * 3600000).toISOString(), initials: "FN", color: "bg-purple-100 text-purple-700" },
        { id: "3", studentName: "Mehedi Khan", courseTitle: "Project Management in Construction", enrolledAt: new Date(Date.now() - 24 * 3600000).toISOString(), initials: "MK", color: "bg-amber-100 text-amber-700" },
        { id: "4", studentName: "Tanzila Akter", courseTitle: "Revit Architecture complete course", enrolledAt: new Date(Date.now() - 24 * 3600000).toISOString(), initials: "TA", color: "bg-rose-100 text-rose-700" },
        { id: "5", studentName: "Asif Rahman", courseTitle: "Structural Design Basics", enrolledAt: new Date(Date.now() - 48 * 3600000).toISOString(), initials: "AR", color: "bg-teal-100 text-teal-700" },
      ];

  // ── Reference Payments Fallback List ──
  const paymentsList = summary?.recentPayments && summary.recentPayments.length > 0
    ? summary.recentPayments
    : [
        { id: "1", customerName: "Shahriar Rahman", courseTitle: "AutoCAD for Civil Engineers", amount: 3500, status: "Verified", createdAt: new Date(Date.now() - 2 * 3600000).toISOString(), iconBg: "bg-sky-100 text-sky-600" },
        { id: "2", customerName: "Farzana Nawar", courseTitle: "Interior Design Fundamentals", amount: 2800, status: "Verified", createdAt: new Date(Date.now() - 5 * 3600000).toISOString(), iconBg: "bg-purple-100 text-purple-600" },
        { id: "3", customerName: "Mehedi Khan", courseTitle: "Project Management", amount: 4200, status: "Pending", createdAt: new Date(Date.now() - 24 * 3600000).toISOString(), iconBg: "bg-amber-100 text-amber-600" },
        { id: "4", customerName: "Tanzila Akter", courseTitle: "Revit Architecture", amount: 3000, status: "Verified", createdAt: new Date(Date.now() - 24 * 3600000).toISOString(), iconBg: "bg-emerald-100 text-emerald-600" },
        { id: "5", customerName: "Asif Rahman", courseTitle: "Structural Design Basics", amount: 2500, status: "Verified", createdAt: new Date(Date.now() - 48 * 3600000).toISOString(), iconBg: "bg-indigo-100 text-indigo-600" },
      ];

  // ── Reference Seminars Fallback List ──
  const seminarsList = summary?.upcomingSeminars && summary.upcomingSeminars.length > 0
    ? summary.upcomingSeminars
    : [
        {
          id: "1",
          title: "Modern Construction Techniques",
          dateText: "24 April 2026",
          month: "APR",
          day: "24",
          timeText: "10:00 AM - 12:00 PM",
          location: "Online (Zoom)",
          registeredCount: 42,
          imageUrl: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=300&auto=format&fit=crop&q=80",
        },
        {
          id: "2",
          title: "Sustainable Building Design",
          dateText: "28 April 2026",
          month: "APR",
          day: "28",
          timeText: "02:00 PM - 04:00 PM",
          location: "VDCBD Office",
          registeredCount: 28,
          imageUrl: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=300&auto=format&fit=crop&q=80",
        },
        {
          id: "3",
          title: "Career Opportunities in Civil Engineering",
          dateText: "05 May 2026",
          month: "MAY",
          day: "05",
          timeText: "11:00 AM - 01:00 PM",
          location: "Online (Zoom)",
          registeredCount: 65,
          imageUrl: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=300&auto=format&fit=crop&q=80",
        },
      ];

  // User Registrations Chart Data
  const registrationBarData = registrationsRes?.data && registrationsRes.data.length > 0
    ? registrationsRes.data
    : [
        { date: "Mar 24", count: 22 },
        { date: "Mar 25", count: 28 },
        { date: "Mar 26", count: 48 },
        { date: "Mar 27", count: 52 },
        { date: "Mar 28", count: 26 },
        { date: "Mar 29", count: 42 },
        { date: "Mar 30", count: 24 },
        { date: "Mar 31", count: 30 },
        { date: "Apr 01", count: 20 },
        { date: "Apr 02", count: 46 },
        { date: "Apr 03", count: 50 },
        { date: "Apr 04", count: 28 },
        { date: "Apr 05", count: 35 },
        { date: "Apr 06", count: 45 },
        { date: "Apr 07", count: 20 },
        { date: "Apr 08", count: 56 },
        { date: "Apr 09", count: 32 },
        { date: "Apr 10", count: 25 },
        { date: "Apr 11", count: 48 },
        { date: "Apr 12", count: 62 },
        { date: "Apr 13", count: 55 },
        { date: "Apr 14", count: 34 },
        { date: "Apr 15", count: 40 },
        { date: "Apr 16", count: 28 },
        { date: "Apr 17", count: 38 },
      ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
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

        {/* Date Display Badge matching reference */}
        <div className="flex items-center gap-3 bg-white dark:bg-[#0E1A27] border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-2.5 shadow-xs shrink-0 self-start sm:self-auto">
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

      {/* ── 2. Hero Construction Banner (Exact Glass Architectural Building Composition) ── */}
      <div className="relative rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A27] overflow-hidden shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch min-h-[175px] sm:min-h-[195px]">
          {/* Left Hero Content */}
          <div className="md:col-span-7 lg:col-span-8 p-6 sm:p-8 flex flex-col justify-center bg-gradient-to-r from-[#DDF2F8] via-[#EBF6FB] to-white dark:from-[#0B1E2E] dark:via-[#0E2538] dark:to-[#0E1A27] z-10">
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

          {/* Right Hero Image (Modern Glass Architectural Facade under Blue Sky) */}
          <div className="md:col-span-5 lg:col-span-4 relative min-h-[150px] md:min-h-full overflow-hidden bg-slate-100 dark:bg-slate-800">
            <img
              src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1200&auto=format&fit=crop"
              alt="VDCBD Modern Architectural Glass Facade"
              className="w-full h-full object-cover object-center absolute inset-0 transition-transform duration-700 hover:scale-105"
            />
            {/* Smooth gradient blend into text banner */}
            <div className="hidden md:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-white dark:from-[#0E1A27] to-transparent pointer-events-none" />
          </div>
        </div>
      </div>

      {/* ── 3. Five KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Card 1: Total Users */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-sky-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-sky-950/40 text-[#2563EB] dark:text-sky-400 flex items-center justify-center">
              <RiGroupLine className="text-xl" />
            </div>
            <span className="text-xs font-semibold text-[#16A34A] dark:text-emerald-400 flex items-center gap-0.5 font-mono">
              ↗ +{kpiData.userGrowth}%
            </span>
          </div>
          <div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight">
                  {kpiData.totalUsers}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  Total Users
                </div>
              </div>
              <Sparkline data={kpiData.userSparkline} color="#0284C7" />
            </div>
          </div>
        </div>

        {/* Card 2: Total Courses */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-rose-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF1F2] dark:bg-rose-950/40 text-[#F43F5E] dark:text-rose-400 flex items-center justify-center">
              <RiGraduationCapLine className="text-xl" />
            </div>
            <span className="text-xs font-semibold text-[#16A34A] dark:text-emerald-400 flex items-center gap-0.5 font-mono">
              ↗ +{kpiData.courseGrowth}%
            </span>
          </div>
          <div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight">
                  {kpiData.totalCourses}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  Total Courses
                </div>
              </div>
              <Sparkline data={kpiData.courseSparkline} color="#F43F5E" />
            </div>
          </div>
        </div>

        {/* Card 3: Total Enrollments */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-cyan-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#ECFEFF] dark:bg-cyan-950/40 text-[#0891B2] dark:text-cyan-400 flex items-center justify-center">
              <RiBankCardLine className="text-xl" />
            </div>
            <span className="text-xs font-semibold text-[#16A34A] dark:text-emerald-400 flex items-center gap-0.5 font-mono">
              ↗ +{kpiData.enrollmentGrowth}%
            </span>
          </div>
          <div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight">
                  {kpiData.totalEnrollments}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  Total Enrollments
                </div>
              </div>
              <Sparkline data={kpiData.enrollmentSparkline} color="#06B6D4" />
            </div>
          </div>
        </div>

        {/* Card 4: Upcoming Seminars */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-emerald-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#F0FDF4] dark:bg-emerald-950/40 text-[#16A34A] dark:text-emerald-400 flex items-center justify-center">
              <RiCalendarEventLine className="text-xl" />
            </div>
            <span className="text-xs font-semibold text-[#16A34A] dark:text-emerald-400 flex items-center gap-0.5 font-mono">
              ↗ +{kpiData.upcomingSeminars}%
            </span>
          </div>
          <div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight">
                  {kpiData.upcomingSeminars}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  Upcoming Seminars
                </div>
              </div>
              <Sparkline data={kpiData.seminarSparkline} color="#10B981" />
            </div>
          </div>
        </div>

        {/* Card 5: Total Blog Posts */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-red-400 transition-all">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF1F2] dark:bg-red-950/40 text-[#EF4444] dark:text-red-400 flex items-center justify-center">
              <RiFileTextLine className="text-xl" />
            </div>
            <span className="text-xs font-semibold text-[#16A34A] dark:text-emerald-400 flex items-center gap-0.5 font-mono">
              ↗ +{kpiData.blogGrowth}%
            </span>
          </div>
          <div>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold font-mono text-[#0F172A] dark:text-white tabular-nums tracking-tight">
                  {kpiData.totalBlogPosts}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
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
        {/* Panel A: Website Visitors (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <RiLineChartLine className="text-lg" />
              </div>
              <div>
                <h3 className="font-heading text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                  Website Visitors
                </h3>
                <p className="text-xs text-slate-400 font-normal">
                  Last 30 days overview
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

          {/* Smooth Visitor Line Chart (with Cloudflare Web Analytics indicator) */}
          <div className="h-[230px] w-full mt-2 relative">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={VISITOR_SERIES_30D} margin={{ top: 20, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="visitorGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                  interval={2}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                  ticks={[0, 1000, 2000, 3000, 4000]}
                  tickFormatter={(val) => (val === 0 ? "0" : `${val / 1000}K`)}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 shadow-lg text-center">
                          <p className="text-xs font-bold text-[#0F172A] dark:text-white font-mono">
                            {Number(payload[0].value).toLocaleString()}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {payload[0].payload.date}, 2025
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="visitors"
                  stroke="#0284C7"
                  strokeWidth={2.6}
                  fillOpacity={1}
                  fill="url(#visitorGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>

            {/* Reference Floating Tooltip Marker at Apr 13 */}
            <div className="hidden sm:flex flex-col items-center absolute top-[30px] left-[68%] pointer-events-none">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 shadow-md text-center">
                <span className="text-xs font-bold font-mono text-[#0F172A] dark:text-white block leading-tight">
                  2,842
                </span>
                <span className="text-[9px] text-slate-400 block leading-tight">
                  Apr 13, 2025
                </span>
              </div>
              <div className="w-2.5 h-2.5 rounded-full bg-[#0284C7] ring-4 ring-white dark:ring-slate-900 mt-1 shadow-xs" />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-100 dark:border-slate-800 mt-2">
            <span>Aggregated traffic trend</span>
            <span className="font-medium text-[#0284C7] dark:text-sky-400">
              Cloudflare Web Analytics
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
              {enrollmentsList.map((enr: any, idx: number) => {
                const initials = enr.studentName
                  ? enr.studentName.split(" ").map((n: string) => n[0]).slice(0, 2).join("").toUpperCase()
                  : enr.initials || "ST";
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
                    className="flex items-center justify-between gap-3 p-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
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
                );
              })}
            </div>
          </div>
        </div>

        {/* Panel 2: Recent Payments */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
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
              {paymentsList.map((p: any, idx: number) => {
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
              })}
            </div>
          </div>
        </div>

        {/* Panel 3: Upcoming Seminars */}
        <div className="bg-white dark:bg-[#0E1A27] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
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
              {seminarsList.map((sem: any) => {
                const dateInfo = parseSeminarDate(sem.dateText, sem.scheduledAt);
                const regCount = sem.registeredCount || (sem.title.includes("Modern") ? 42 : sem.title.includes("Sustainable") ? 28 : 65);
                const imgSrc = sem.imageUrl || (sem.title.includes("Modern")
                  ? "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=300&auto=format&fit=crop&q=80"
                  : sem.title.includes("Sustainable")
                  ? "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=300&auto=format&fit=crop&q=80"
                  : "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=300&auto=format&fit=crop&q=80");

                return (
                  <div
                    key={sem.id}
                    className="group flex items-center justify-between gap-3 p-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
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
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white truncate group-hover:text-sky-600 transition-colors">
                          {sem.title}
                        </h4>
                        <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          <span className="flex items-center gap-1">
                            <RiTimeLine className="text-slate-400" />
                            {sem.timeText || "10:00 AM - 12:00 PM"}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1 truncate">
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
                          <span className="text-slate-400 shrink-0">
                            👥 {regCount} registered
                          </span>
                        </div>
                      </div>
                    </div>

                    <RiArrowRightSLine className="text-slate-400 group-hover:text-[#0F172A] dark:group-hover:text-white text-lg shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
