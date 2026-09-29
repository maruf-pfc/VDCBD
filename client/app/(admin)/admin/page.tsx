"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { courseService } from "@/services/course.service";
import { projectService } from "@/services/project.service";
import { cmsService } from "@/services/cms.service";
import { jobService } from "@/services/job.service";
import { userService } from "@/services/user.service";
import { paymentService } from "@/services/progress.service";
import { useTranslation } from "@/hooks/useTranslation";
import {
  RiBuildingLine,
  RiTeamLine,
  RiShieldCheckLine,
  RiCoinsLine,
  RiTimeLine,
  RiPieChartLine,
  RiBarChartLine,
  RiLineChartLine,
  RiGroupLine,
  RiArrowRightLine,
  RiPulseLine,
} from "react-icons/ri";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

// Chart colour palette mapped to design system tokens
const PALETTE = {
  primary: "#135c7c", // Brand Petrol Blue (--primary)
  secondary: "#39c2e3", // Brand Cyan (--secondary)
  green: "#16a34a",   // Semantic Success
  amber: "#d97706",   // Semantic Warning
  red: "#dc2626",     // Semantic Destructive
  cyan: "#0284c7",    // Technical Cyan
  slate: "#64748b",   // Muted Slate
  dark: "#0f172a",    // Heading Slate
};

const BAR_COLORS = [
  "#135c7c", // Primary Petrol
  "#39c2e3", // Secondary Cyan
  "#0284c7", // Sky/Blue
  "#16a34a", // Emerald Green
  "#d97706", // Amber
  "#64748b", // Slate
];

// Shared chart card wrapper
function ChartCard({
  title,
  icon: Icon,
  children,
  loading,
  empty,
  emptyMsg,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  loading?: boolean;
  empty?: boolean;
  emptyMsg?: string;
}) {
  return (
    <div className="rounded-[1.35rem] border border-border/70 bg-card/95 p-5 shadow-sm ring-1 ring-black/[0.02] transition-all hover:-translate-y-0.5 hover:shadow-md">
      <h3 className="font-heading text-sm font-bold text-heading flex items-center gap-2 mb-4">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="text-lg" />
        </span>
        <span>{title}</span>
      </h3>
      <div>
        {loading ? (
          <div className="h-48 rounded-2xl bg-muted/50 animate-pulse flex flex-col justify-end p-4 gap-2">
            <div className="h-3 w-1/3 bg-muted rounded" />
            <div className="h-2 w-1/2 bg-muted/80 rounded" />
          </div>
        ) : empty ? (
          <div className="h-48 flex items-center justify-center text-xs text-muted-foreground font-mono">
            {emptyMsg}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { language } = useTranslation();
  const { data: coursesRes, isLoading: coursesLoading } = useQuery({
    queryKey: ["admin-courses"],
    queryFn: () => courseService.getAll(false),
  });
  const { data: projectsRes, isLoading: projectsLoading } = useQuery({
    queryKey: ["admin-projects"],
    queryFn: () => projectService.getAll(false),
  });
  const { data: chatbotRes, isLoading: chatbotLoading } = useQuery({
    queryKey: ["cms-chatbot-context"],
    queryFn: () => cmsService.getByIdentifier("ai-chatbot-context"),
  });
  const { data: jobsRes } = useQuery({
    queryKey: ["admin-jobs"],
    queryFn: () => jobService.getAll(false),
  });
  const { data: usersRes, isLoading: usersLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => userService.getAll(),
  });
  const { data: paymentsRes, isLoading: paymentsLoading } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: () => paymentService.getAllPayments(),
  });

  const courses = coursesRes?.data || [];
  const projects = projectsRes?.data || [];
  const chatbotActive = chatbotRes?.data?.isActive
    ? language === "en" ? "Active" : "সক্রিয়"
    : language === "en" ? "Inactive" : "নিষ্ক্রিয়";
  const jobs = jobsRes?.data || [];
  const users = usersRes?.data || [];
  const payments: any[] = paymentsRes?.data || [];

  // ── Derived metrics ──
  const totalRevenue = payments
    .filter((p) => p.status?.toLowerCase() === "success" || p.status?.toLowerCase() === "approved")
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const pendingPayments = payments.filter(
    (p) => p.status?.toLowerCase() === "pending" || p.status?.toLowerCase() === "submitted"
  ).length;
  const approvedPayments = payments.filter(
    (p) => p.status?.toLowerCase() === "success" || p.status?.toLowerCase() === "approved"
  ).length;
  const refundedPayments = payments.filter(
    (p) => p.status?.toLowerCase() === "refunded"
  ).length;

  const completedProjects = projects.filter(
    (p) => p.status?.toLowerCase() === "completed"
  ).length;
  const runningProjects = projects.filter(
    (p) => p.status?.toLowerCase() === "running" || p.status?.toLowerCase() === "ongoing"
  ).length;

  const adminUsers = users.filter((u) => u.role === "Admin").length;
  const studentUsers = users.filter((u) => u.role === "Student").length;
  const regularUsers = users.filter((u) => u.role === "User").length;

  // ── Chart datasets ──
  const paymentChartData = [
    { name: language === "en" ? "Approved" : "অনুমোদিত", value: approvedPayments, color: PALETTE.green },
    { name: language === "en" ? "Pending" : "যাচাইাধীন", value: pendingPayments, color: PALETTE.amber },
    { name: language === "en" ? "Refunded" : "ফেরত", value: refundedPayments, color: PALETTE.red },
  ].filter((d) => d.value > 0);

  const userRolesData = [
    { name: language === "en" ? "Students" : "শিক্ষার্থী", value: studentUsers, color: PALETTE.primary },
    { name: language === "en" ? "Admins" : "অ্যাডমিন", value: adminUsers, color: PALETTE.secondary },
    { name: language === "en" ? "Users" : "ব্যবহারকারী", value: regularUsers, color: PALETTE.cyan },
  ].filter((d) => d.value > 0);

  const projectStatusData = [
    { name: language === "en" ? "Completed" : "সম্পন্ন", value: completedProjects, color: PALETTE.green },
    { name: language === "en" ? "Running" : "চলমান", value: runningProjects, color: PALETTE.primary },
    {
      name: language === "en" ? "Others" : "অন্যান্য",
      value: Math.max(0, projects.length - completedProjects - runningProjects),
      color: PALETTE.slate,
    },
  ].filter((d) => d.value > 0);

  const enrollmentBarData = courses.map((course, index) => {
    const codeNumber = `C${String(index + 1).padStart(2, "0")}`;
    return {
      name: codeNumber,
      fullName: course.title,
      enrollments: users.filter((u) =>
        u.enrolledCourses?.some((ec) => ec.courseId === course.id)
      ).length,
      fill: BAR_COLORS[index % BAR_COLORS.length],
    };
  });

  const stats = [
    {
      label: language === "en" ? "Total Revenue" : "মোট অর্জিত রাজস্ব",
      value: `${totalRevenue.toLocaleString()} ৳`,
      loading: paymentsLoading,
      icon: RiCoinsLine,
      color: "text-green-500 bg-green-500/10 border-green-500/25",
    },
    {
      label: language === "en" ? "Showcase Projects" : "শোকেস প্রজেক্ট",
      value:
        language === "en"
          ? `${completedProjects} Done / ${runningProjects} Running`
          : `${completedProjects} সম্পন্ন / ${runningProjects} চলমান`,
      loading: projectsLoading,
      icon: RiBuildingLine,
      color: "text-cyan-500 bg-cyan-500/10 border-cyan-500/25",
    },
    {
      label: language === "en" ? "Enrolled Students" : "এনরোলকৃত শিক্ষার্থী",
      value: `${studentUsers}`,
      loading: usersLoading,
      icon: RiTeamLine,
      color: "text-primary bg-primary/10 border-primary/25",
    },
    {
      label: language === "en" ? "Pending Payments" : "যাচাইাধীন পেমেন্ট",
      value: `${pendingPayments}`,
      loading: paymentsLoading,
      icon: RiTimeLine,
      color: "text-amber-500 bg-amber-500/10 border-amber-500/25",
    },
  ];

  // Extra Insights Calculations
  const totalPaymentsCount = approvedPayments + pendingPayments + refundedPayments;
  const paymentApprovalRate = totalPaymentsCount > 0 
    ? Math.round((approvedPayments / totalPaymentsCount) * 100) 
    : 0;

  const averageStudentsPerCourse = courses.length > 0
    ? (studentUsers / courses.length).toFixed(1)
    : "0";

  const projectCompletionRate = projects.length > 0
    ? Math.round((completedProjects / projects.length) * 100)
    : 0;

  const systemAlertsCount = pendingPayments + (chatbotRes?.data?.isActive ? 0 : 1);

  const healthItems = [
    {
      label: language === "en" ? "Payment approval" : "পেমেন্ট অনুমোদন",
      value: `${paymentApprovalRate}%`,
      tone: paymentApprovalRate >= 75 ? "text-green-600" : "text-amber-600",
    },
    {
      label: language === "en" ? "Avg. students/course" : "প্রতি কোর্সে গড় শিক্ষার্থী",
      value: averageStudentsPerCourse,
      tone: "text-primary",
    },
    {
      label: language === "en" ? "Project completion" : "প্রজেক্ট সম্পন্ন",
      value: `${projectCompletionRate}%`,
      tone: "text-cyan-600",
    },
    {
      label: language === "en" ? "Attention needed" : "মনোযোগ প্রয়োজন",
      value: systemAlertsCount,
      tone: systemAlertsCount > 0 ? "text-amber-600" : "text-green-600",
    },
  ];

  const quickLinks = [
    { label: language === "en" ? "Review payments" : "পেমেন্ট যাচাই", href: "/admin/payments" },
    { label: language === "en" ? "Manage courses" : "কোর্স পরিচালনা", href: "/admin/courses" },
    { label: language === "en" ? "Manage users" : "ব্যবহারকারী পরিচালনা", href: "/admin/users" },
  ];

  // Custom tooltip style
  const chartTooltipStyle = {
    backgroundColor: "var(--card)",
    border: "1px solid var(--border)",
    borderRadius: "8px",
    fontSize: "11px",
    fontFamily: "monospace",
    color: "var(--foreground)",
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
  };

  return (
    <div className="min-h-screen space-y-6 bg-gradient-to-br from-background via-background to-primary/5 px-4 py-6 sm:px-6">
      <title>{language === "en" ? "Dashboard Overview | VDCBD Admin" : "ড্যাশবোর্ড ওভারভিউ | অ্যাডমিন প্যানেল"}</title>

      <section className="overflow-hidden rounded-[1.75rem] border border-primary/15 bg-card/95 shadow-sm ring-1 ring-black/[0.02]">
        <div className="grid gap-6 p-6 lg:grid-cols-[1fr_420px] lg:p-8">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
              <RiPulseLine className="text-sm" />
              {language === "en" ? "Live business overview" : "লাইভ বিজনেস ওভারভিউ"}
            </div>
            <div className="space-y-2">
              <h1 className="font-heading text-3xl font-black tracking-tight text-heading sm:text-4xl">
                {language === "en" ? "Admin Command Center" : "অ্যাডমিন কমান্ড সেন্টার"}
              </h1>
              <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
                {language === "en"
                  ? "Track revenue, enrollments, content health, and pending operations from one polished control room."
                  : "একটি পরিচ্ছন্ন কন্ট্রোল রুম থেকে রাজস্ব, এনরোলমেন্ট, কনটেন্ট হেলথ এবং পেন্ডিং অপারেশন দেখুন।"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {quickLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-xs font-bold text-heading shadow-xs transition hover:border-primary/40 hover:text-primary"
                >
                  {item.label}
                  <RiArrowRightLine />
                </Link>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-3xl border border-border/70 bg-background/80 p-3">
            {healthItems.map((item) => (
              <div key={item.label} className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.label}</p>
                <p className={`mt-2 font-mono text-2xl font-black tabular-nums ${item.tone}`}>{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, loading, icon: Icon, color }) => (
          <div
            key={label}
            className="group rounded-[1.35rem] border border-border/70 bg-card/95 p-5 shadow-sm ring-1 ring-black/[0.02] transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="font-heading text-xs font-bold text-muted-foreground transition-colors group-hover:text-primary">
                {label}
              </span>
              <div className={`flex size-10 shrink-0 items-center justify-center rounded-2xl border ${color} transition-all duration-300 group-hover:scale-105`}>
                <Icon className="text-lg" />
              </div>
            </div>
            <div className="pt-4">
              {loading ? (
                <div className="h-7 w-24 animate-pulse rounded bg-muted" />
              ) : (
                <span className="font-mono text-2xl font-black tracking-tight text-heading tabular-nums">{value}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ── Charts Row 1: Payment Donut + Enrollment Bar ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Payment Status Donut */}
        <ChartCard
          title={language === "en" ? "Payment Status Breakdown" : "পেমেন্ট স্ট্যাটাস বিশ্লেষণ"}
          icon={RiPieChartLine}
          loading={paymentsLoading}
          empty={payments.length === 0}
          emptyMsg={language === "en" ? "No payment data yet." : "এখনো কোনো পেমেন্ট নেই।"}
        >
          <div className="relative">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={paymentChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                  strokeWidth={0}
                >
                  {paymentChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(value: any, name: any) => [`${value} transactions`, name]}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: "11px", fontFamily: "monospace" }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ height: "220px" }}>
              <p className="text-2xl font-mono font-black text-heading leading-none">{payments.length}</p>
              <p className="text-[9px] text-muted-foreground font-mono uppercase tracking-wider mt-1">Total</p>
            </div>
          </div>
        </ChartCard>

        {/* Course Enrollment Bar Chart */}
        <ChartCard
          title={language === "en" ? "Course Enrollment Analytics" : "কোর্স এনরোলমেন্ট অ্যানালিটিক্স"}
          icon={RiBarChartLine}
          loading={coursesLoading || usersLoading}
          empty={courses.length === 0}
          emptyMsg={language === "en" ? "No courses in catalog." : "ক্যাটালগে কোনো কোর্স নেই।"}
        >
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={enrollmentBarData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fontFamily: "monospace", fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fontFamily: "monospace", fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={chartTooltipStyle}
                formatter={(value: any, _: any, props: any) => [
                  `${value} enrolled`,
                  props?.payload?.fullName ? `${props.payload.name}: ${props.payload.fullName}` : "Course",
                ]}
              />
              <Bar dataKey="enrollments" radius={[6, 6, 0, 0]} maxBarSize={48}>
                {enrollmentBarData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-3 max-h-24 overflow-y-auto border-t border-border/40 pt-2.5 space-y-1.5 scrollbar-thin">
            {enrollmentBarData.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                <span className="flex items-center gap-1.5 truncate">
                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: d.fill }} />
                  <span className="font-bold text-heading">{d.name}:</span>
                  <span className="truncate">{d.fullName}</span>
                </span>
                <span className="shrink-0 font-bold ml-2">({d.enrollments})</span>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      {/* ── Charts Row 2: User Roles Pie + Project Status Ring ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

        {/* User Roles Distribution */}
        <ChartCard
          title={language === "en" ? "User Role Distribution" : "ব্যবহারকারীর রোল বিভাজন"}
          icon={RiGroupLine}
          loading={usersLoading}
          empty={users.length === 0}
          emptyMsg={language === "en" ? "No users yet." : "কোনো ব্যবহারকারী নেই।"}
        >
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={userRolesData}
                cx="50%"
                cy="45%"
                outerRadius={72}
                dataKey="value"
                strokeWidth={0}
                paddingAngle={4}
                label={({ name, value }) => `${name}: ${value}`}
                labelLine={false}
              >
                {userRolesData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={chartTooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap justify-center gap-3 mt-1">
            {userRolesData.map((d) => {
              let dotBg = "bg-primary";
              if (d.name?.includes("Admin") || d.name?.includes("অ্যাডমিন")) {
                dotBg = "bg-purple-500";
              } else if (d.name?.includes("User") || d.name?.includes("ব্যবহারকারী")) {
                dotBg = "bg-cyan-500";
              }
              return (
                <span key={d.name} className="flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${dotBg}`} />
                  {d.name} ({d.value})
                </span>
              );
            })}
          </div>
        </ChartCard>

        {/* Project Status Ring */}
        <ChartCard
          title={language === "en" ? "Project Pipeline Status" : "প্রজেক্ট পাইপলাইন স্ট্যাটাস"}
          icon={RiLineChartLine}
          loading={projectsLoading}
          empty={projects.length === 0}
          emptyMsg={language === "en" ? "No projects yet." : "কোনো প্রজেক্ট নেই।"}
        >
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={projectStatusData}
                cx="50%"
                cy="50%"
                innerRadius={48}
                outerRadius={72}
                dataKey="value"
                strokeWidth={0}
                paddingAngle={4}
              >
                {projectStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={chartTooltipStyle} />
              <Legend
                iconType="circle"
                iconSize={7}
                wrapperStyle={{ fontSize: "10px", fontFamily: "monospace" }}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Operational Assets Summary */}
        <div className="rounded-[1.35rem] border border-border/70 bg-card/95 p-5 shadow-sm ring-1 ring-black/[0.02] transition-all hover:-translate-y-0.5 hover:shadow-md">
          <h3 className="font-heading mb-4 flex items-center gap-2 text-sm font-bold text-heading">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <RiShieldCheckLine className="text-lg" />
            </span>
            <span>{language === "en" ? "Operational Summary" : "অপারেশনাল সামারি"}</span>
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: language === "en" ? "Courses" : "কোর্স", value: courses.length, color: "text-primary" },
              { label: language === "en" ? "Job Posts" : "নিয়োগ বিজ্ঞপ্তি", value: jobs.length, color: "text-violet-500" },
              { label: language === "en" ? "Total Users" : "মোট ব্যবহারকারী", value: users.length, color: "text-cyan-500" },
              { label: language === "en" ? "Chatbot" : "চ্যাটবট", value: chatbotLoading ? "..." : chatbotActive, color: "text-green-500" },
            ].map((item) => (
              <div key={item.label} className="space-y-1 rounded-2xl border border-border/70 bg-background/70 p-3 transition-all hover:border-primary/25">
                <span className="block font-heading text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.label}</span>
                <p className={`font-mono text-lg font-black ${item.color}`}>{item.value}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-border/60 pt-4">
            <p className="text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-wider">
              {language === "en" ? "Revenue Pipeline" : "রাজস্ব পাইপলাইন"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1 text-[10px] font-mono font-bold text-green-600">
                ✓ {language === "en" ? "Approved" : "অনুমোদিত"}: {approvedPayments}
              </span>
              <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-[10px] font-mono font-bold text-amber-600">
                ⏳ {language === "en" ? "Pending" : "যাচাইাধীন"}: {pendingPayments}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
