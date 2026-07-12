"use client";

import { useQuery } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { courseService } from "@/services/course.service";
import { projectService } from "@/services/project.service";
import { cmsService } from "@/services/cms.service";
import { jobService } from "@/services/job.service";
import { userService } from "@/services/user.service";
import { paymentService } from "@/services/progress.service";
import { useTranslation } from "@/hooks/useTranslation";
import {
  RiBookOpenLine,
  RiBuildingLine,
  RiTeamLine,
  RiShieldCheckLine,
  RiCoinsLine,
  RiTimeLine,
  RiPieChartLine,
  RiBarChartLine,
  RiLineChartLine,
  RiGroupLine,
} from "react-icons/ri";

// SSR-safe recharts imports
const ResponsiveContainer = dynamic(
  () => import("recharts").then((m) => m.ResponsiveContainer),
  { ssr: false }
);
const PieChart = dynamic(() => import("recharts").then((m) => m.PieChart), { ssr: false });
const Pie = dynamic(() => import("recharts").then((m) => m.Pie), { ssr: false });
const Cell = dynamic(() => import("recharts").then((m) => m.Cell), { ssr: false });
const Tooltip = dynamic(() => import("recharts").then((m) => m.Tooltip), { ssr: false });
const Legend = dynamic(() => import("recharts").then((m) => m.Legend), { ssr: false });
const BarChart = dynamic(() => import("recharts").then((m) => m.BarChart), { ssr: false });
const Bar = dynamic(() => import("recharts").then((m) => m.Bar), { ssr: false });
const XAxis = dynamic(() => import("recharts").then((m) => m.XAxis), { ssr: false });
const YAxis = dynamic(() => import("recharts").then((m) => m.YAxis), { ssr: false });
const CartesianGrid = dynamic(() => import("recharts").then((m) => m.CartesianGrid), { ssr: false });

// Chart colour palette
const PALETTE = {
  primary: "#4B9CD3",
  green: "#22c55e",
  amber: "#f59e0b",
  red: "#ef4444",
  cyan: "#06b6d4",
  violet: "#8b5cf6",
  rose: "#f43f5e",
  slate: "#64748b",
};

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
  const payments = paymentsRes?.data || [];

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
    { name: language === "en" ? "Admins" : "অ্যাডমিন", value: adminUsers, color: PALETTE.violet },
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

  const enrollmentBarData = courses.map((course) => ({
    name: course.title?.length > 18 ? course.title.substring(0, 18) + "…" : course.title,
    fullName: course.title,
    enrollments: users.filter((u) =>
      u.enrolledCourses?.some((ec) => ec.courseId === course.id)
    ).length,
  }));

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

  // Shared chart card wrapper
  const ChartCard = ({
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
  }) => (
    <div className="rounded-2xl border border-border bg-card p-5 relative blueprint-corners shadow-sm">
      <div className="blueprint-corners-inner" />
      <h3 className="font-heading font-bold text-[11px] text-heading border-b border-border/60 pb-3 flex items-center gap-2 relative z-10 uppercase tracking-wider mb-4">
        <Icon className="text-primary text-base" />
        <span>{title}</span>
      </h3>
      <div className="relative z-10">
        {loading ? (
          <div className="h-48 flex items-center justify-center">
            <div className="w-10 h-10 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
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

  // Custom tooltip style
  const chartTooltipStyle = {
    backgroundColor: "hsl(var(--card))",
    border: "1px solid hsl(var(--border))",
    borderRadius: "10px",
    fontSize: "11px",
    fontFamily: "monospace",
    color: "hsl(var(--foreground))",
    boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
  };

  return (
    <div className="px-4 py-6 sm:px-6 space-y-6 bg-[#FAFAFA] min-h-screen">
      <title>{language === "en" ? "Dashboard Overview | VDCBD Admin" : "ড্যাশবোর্ড ওভারভিউ | অ্যাডমিন প্যানেল"}</title>

      {/* Header Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-primary/25 bg-gradient-to-br from-primary/5 via-secondary/5 to-transparent p-4 sm:p-6 blueprint-corners">
        <div className="blueprint-corners-inner" />
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="space-y-1">
            <span className="inline-flex px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary text-[10px] font-mono font-bold uppercase tracking-wider">
              {language === "en" ? "System Control Center" : "সিস্টেম কন্ট্রোল সেন্টার"}
            </span>
            <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-heading">
              {language === "en" ? "Admin Analytics & System Overview" : "অ্যাডমিন অ্যানালিটিক্স ও সিস্টেম ওভারভিউ"}
            </h1>
            <p className="text-muted-foreground text-xs mt-0.5">
              {language === "en"
                ? "Revenue metrics, enrollment analytics, user distribution, and project pipeline status."
                : "রাজস্ব পরিসংখ্যান, এনরোলমেন্ট অ্যানালিটিক্স, ব্যবহারকারী বিভাজন এবং প্রজেক্ট পাইপলাইন।"}
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border text-xs font-mono font-bold text-muted-foreground shadow-sm shrink-0">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
            <span>{language === "en" ? "API GATEWAY: ONLINE" : "এপিআই গেটওয়ে: অনলাইন"}</span>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, loading, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-xl border border-border/80 bg-card p-5 hover:border-primary/40 hover:scale-[1.02] hover:shadow-md transition-all duration-300 relative blueprint-corners group"
          >
            <div className="blueprint-corners-inner" />
            <div className="flex items-center justify-between relative z-10">
              <span className="text-[10px] font-heading font-extrabold uppercase tracking-wider text-muted-foreground group-hover:text-primary transition-colors">
                {label}
              </span>
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${color} transition-all duration-300 group-hover:scale-110`}>
                <Icon className="text-lg" />
              </div>
            </div>
            <div className="relative z-10 pt-2">
              {loading ? (
                <div className="h-6 w-20 bg-muted rounded animate-pulse" />
              ) : (
                <span className="text-xl font-mono font-bold tracking-tight text-heading">{value}</span>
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
                <defs>
                  <linearGradient id="gradApproved" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>
                  <linearGradient id="gradPending" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#d97706" />
                  </linearGradient>
                  <linearGradient id="gradRefunded" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" />
                    <stop offset="100%" stopColor="#b91c1c" />
                  </linearGradient>
                </defs>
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
                  {paymentChartData.map((entry, index) => {
                    let fillUrl = "url(#gradApproved)";
                    if (entry.name?.includes("Pending") || entry.name?.includes("যাচাইাধীন")) {
                      fillUrl = "url(#gradPending)";
                    } else if (entry.name?.includes("Refunded") || entry.name?.includes("ফেরত")) {
                      fillUrl = "url(#gradRefunded)";
                    }
                    return <Cell key={`cell-${index}`} fill={fillUrl} />;
                  })}
                </Pie>
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(value: number, name: string) => [`${value} transactions`, name]}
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
              <defs>
                <linearGradient id="barGrad0" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6"/><stop offset="100%" stopColor="#1d4ed8"/></linearGradient>
                <linearGradient id="barGrad1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981"/><stop offset="100%" stopColor="#047857"/></linearGradient>
                <linearGradient id="barGrad2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6"/><stop offset="100%" stopColor="#6d28d9"/></linearGradient>
                <linearGradient id="barGrad3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f59e0b"/><stop offset="100%" stopColor="#b45309"/></linearGradient>
                <linearGradient id="barGrad4" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ec4899"/><stop offset="100%" stopColor="#be185d"/></linearGradient>
                <linearGradient id="barGrad5" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#06b6d4"/><stop offset="100%" stopColor="#0891b2"/></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fontFamily: "monospace", fill: "hsl(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fontFamily: "monospace", fill: "hsl(var(--muted-foreground))" }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={chartTooltipStyle}
                formatter={(value: number, _: string, props: { payload?: { fullName?: string } }) => [
                  `${value} enrolled`,
                  props?.payload?.fullName || "Course",
                ]}
              />
              <Bar dataKey="enrollments" radius={[6, 6, 0, 0]} maxBarSize={48}>
                {enrollmentBarData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={`url(#barGrad${index % 6})`} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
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
              <defs>
                <linearGradient id="roleStudents" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#4338ca" />
                </linearGradient>
                <linearGradient id="roleAdmins" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#6d28d9" />
                </linearGradient>
                <linearGradient id="roleUsers" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#0891b2" />
                </linearGradient>
              </defs>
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
                {userRolesData.map((entry, index) => {
                  let fillUrl = "url(#roleStudents)";
                  if (entry.name?.includes("Admin") || entry.name?.includes("অ্যাডমিন")) {
                    fillUrl = "url(#roleAdmins)";
                  } else if (entry.name?.includes("User") || entry.name?.includes("ব্যবহারকারী")) {
                    fillUrl = "url(#roleUsers)";
                  }
                  return <Cell key={`cell-${index}`} fill={fillUrl} />;
                })}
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
              <defs>
                <linearGradient id="projCompleted" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#047857" />
                </linearGradient>
                <linearGradient id="projRunning" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#1d4ed8" />
                </linearGradient>
                <linearGradient id="projOthers" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#94a3b8" />
                  <stop offset="100%" stopColor="#64748b" />
                </linearGradient>
              </defs>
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
                {projectStatusData.map((entry, index) => {
                  let fillUrl = "url(#projOthers)";
                  if (entry.name?.includes("Completed") || entry.name?.includes("সম্পন্ন")) {
                    fillUrl = "url(#projCompleted)";
                  } else if (entry.name?.includes("Running") || entry.name?.includes("চলমান")) {
                    fillUrl = "url(#projRunning)";
                  }
                  return <Cell key={`cell-${index}`} fill={fillUrl} />;
                })}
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
        <div className="rounded-2xl border border-border bg-card p-5 relative blueprint-corners shadow-sm">
          <div className="blueprint-corners-inner" />
          <h3 className="font-heading font-bold text-[11px] text-heading border-b border-border/60 pb-3 flex items-center gap-2 relative z-10 uppercase tracking-wider mb-4">
            <RiShieldCheckLine className="text-primary text-base" />
            <span>{language === "en" ? "Operational Summary" : "অপারেশনাল সামারি"}</span>
          </h3>
          <div className="grid grid-cols-2 gap-3 relative z-10">
            {[
              { label: language === "en" ? "Courses" : "কোর্স", value: courses.length, color: "text-primary" },
              { label: language === "en" ? "Job Posts" : "নিয়োগ বিজ্ঞপ্তি", value: jobs.length, color: "text-violet-500" },
              { label: language === "en" ? "Total Users" : "মোট ব্যবহারকারী", value: users.length, color: "text-cyan-500" },
              { label: language === "en" ? "Chatbot" : "চ্যাটবট", value: chatbotLoading ? "..." : chatbotActive, color: "text-green-500" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-border bg-muted/10 p-3 space-y-0.5 hover:border-primary/20 transition-all">
                <span className="text-[10px] font-heading font-bold text-muted-foreground uppercase tracking-wider block">{item.label}</span>
                <p className={`text-base font-mono font-bold ${item.color}`}>{item.value}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-border/60 pt-3 mt-4 relative z-10 space-y-1.5">
            <p className="text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-wider">
              {language === "en" ? "Revenue Pipeline" : "রাজস্ব পাইপলাইন"}
            </p>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded bg-green-500/10 border border-green-500/20 text-green-600 text-[10px] font-mono font-bold">
                ✓ {language === "en" ? "Approved" : "অনুমোদিত"}: {approvedPayments}
              </span>
              <span className="px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-amber-600 text-[10px] font-mono font-bold animate-pulse">
                ⏳ {language === "en" ? "Pending" : "যাচাইাধীন"}: {pendingPayments}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* System Status */}
      <div className="rounded-2xl border border-border bg-card p-5 relative blueprint-corners shadow-sm">
        <div className="blueprint-corners-inner" />
        <h2 className="font-heading font-bold text-[11px] uppercase tracking-wider text-heading mb-4 relative z-10">
          {language === "en" ? "System Status & Environment" : "সিস্টেম স্ট্যাটাস ও পরিবেশ"}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-border/60 relative z-10">
          <div className="space-y-1">
            <span className="text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-wider">
              {language === "en" ? "Storage Engine" : "স্টোরেজ ইঞ্জিন"}
            </span>
            <p className="text-xs font-heading font-bold text-heading">PostgreSQL (NeonDB)</p>
          </div>
          <div className="space-y-1 sm:pl-6 pt-3 sm:pt-0">
            <span className="text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-wider">
              {language === "en" ? "API Runtime" : "এপিআই রানটাইম"}
            </span>
            <p className="text-xs font-heading font-bold text-heading">ASP.NET Core / Kestrel</p>
          </div>
          <div className="space-y-1 sm:pl-6 pt-3 sm:pt-0">
            <span className="text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-wider">
              {language === "en" ? "Database Status" : "ডাটাবেস স্ট্যাটাস"}
            </span>
            <p className="text-xs text-green-600 font-bold flex items-center gap-1.5 uppercase font-heading">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-ping" />
              {language === "en" ? "ONLINE & ACTIVE" : "অনলাইন ও সক্রিয়"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

