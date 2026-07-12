"use client";

import { useQuery } from "@tanstack/react-query";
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
  RiCheckboxCircleLine,
  RiTimeLine,
} from "react-icons/ri";

export default function AdminDashboardPage() {
  const { language } = useTranslation();

  // Fetch telemetry datasets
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

  const { data: jobsRes, isLoading: jobsLoading } = useQuery({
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
    ? (language === "en" ? "Active" : "সক্রিয়") 
    : (language === "en" ? "Inactive" : "নিষ্ক্রিয়");
  const jobs = jobsRes?.data || [];
  const users = usersRes?.data || [];
  const payments = paymentsRes?.data || [];

  // Metrics computing
  const totalRevenue = payments
    .filter((p) => p.status === "Success")
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const pendingPayments = payments.filter((p) => p.status === "Pending" || p.status === "Submitted").length;
  const approvedPayments = payments.filter((p) => p.status === "Success" || p.status === "Approved").length;

  const completedProjects = projects.filter((p) => p.status === "Completed").length;
  const runningProjects = projects.filter((p) => p.status === "Running" || p.status === "Ongoing").length;

  const adminUsers = users.filter((u) => u.role === "Admin").length;
  const studentUsers = users.filter((u) => u.role === "Student").length;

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
      value: language === "en" 
        ? `${completedProjects} Done / ${runningProjects} Running`
        : `${completedProjects} সম্পন্ন / ${runningProjects} চলমান`,
      loading: projectsLoading,
      icon: RiBuildingLine,
      color: "text-cyan-500 bg-cyan-500/10 border-cyan-500/25",
    },
    {
      label: language === "en" ? "Active Enrolled Students" : "এনরোলকৃত সক্রিয় শিক্ষার্থী",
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

  return (
    <div className="px-5 py-6 lg:px-6 space-y-8 bg-[#FAFAFA] min-h-screen">
      <title>{language === "en" ? "Dashboard Overview | VDCBD Admin" : "ড্যাশবোর্ড ওভারভিউ | অ্যাডমিন প্যানেল"}</title>

      {/* Header Welcome Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-primary/25 bg-gradient-to-br from-primary/5 via-secondary/5 to-transparent p-4 sm:p-6 blueprint-corners">
        <div className="blueprint-corners-inner" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1">
            <span className="inline-flex px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary text-[10px] font-mono font-bold uppercase tracking-wider">
              {language === "en" ? "System Control Center" : "সিস্টেম কন্ট্রোল সেন্টার"}
            </span>
            <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-heading">
              {language === "en" ? "Admin Analytics & System Overview" : "অ্যাডমিন অ্যানালিটিক্স ও সিস্টেম ওভারভিউ"}
            </h1>
            <p className="text-muted-foreground text-xs font-sans mt-0.5">
              {language === "en" 
                ? "Detailed metrics, financial reconciliations, career openings telemetry, and project completions status."
                : "বিস্তারিত পরিসংখ্যান, পেমেন্ট ট্র্যাকিং, নিয়োগ বিজ্ঞপ্তি এবং প্রজেক্টের সামগ্রিক অবস্থা।"}
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border text-xs font-mono font-bold text-muted-foreground shadow-sm">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
            <span>{language === "en" ? "API GATEWAY: ONLINE" : "এপিআই গেটওয়ে: অনলাইন"}</span>
          </div>
        </div>
      </div>

      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map(({ label, value, loading, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-xl border border-border/80 bg-card p-6 hover:border-primary/40 hover:scale-[1.02] hover:shadow-md transition-all duration-300 relative blueprint-corners group"
          >
            <div className="blueprint-corners-inner" />
            <div className="flex items-center justify-between relative z-10">
              <span className="text-[10px] font-heading font-extrabold uppercase tracking-wider text-muted-foreground group-hover:text-primary transition-colors">{label}</span>
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${color} transition-all duration-300 group-hover:scale-110`}>
                <Icon className="text-lg" />
              </div>
            </div>
            <div className="relative z-10 pt-2">
              {loading ? (
                <div className="h-6 w-16 bg-muted rounded animate-pulse" />
              ) : (
                <span className="text-xl font-mono font-bold tracking-tight text-heading">{value}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Analytics Breakdown & Metrics Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Course Popularity & Registry Metrics */}
        <div className="rounded-2xl border border-border bg-card p-6 space-y-6 relative blueprint-corners shadow-sm">
          <div className="blueprint-corners-inner" />
          <h3 className="font-heading font-bold text-xs text-heading border-b border-border/60 pb-3 flex items-center gap-2 relative z-10 uppercase tracking-wider">
            <RiBookOpenLine className="text-primary text-base animate-pulse" />
            <span>{language === "en" ? "Course Enrollments & Inventory" : "কোর্স এনরোলমেন্ট ও তালিকা"}</span>
          </h3>

          {coursesLoading ? (
            <div className="space-y-3 relative z-10">
              <div className="h-4 bg-muted rounded w-3/4 animate-pulse" />
              <div className="h-4 bg-muted rounded w-1/2 animate-pulse" />
            </div>
          ) : courses.length === 0 ? (
            <p className="text-xs text-muted-foreground font-mono relative z-10">
              {language === "en" ? "No courses registered in catalog." : "ক্যাটালগে কোনো কোর্স পাওয়া যায়নি।"}
            </p>
          ) : (
            <div className="space-y-4 relative z-10">
              {courses.map((course) => {
                const count = users.filter((u) =>
                  u.enrolledCourses?.some((ec) => ec.courseId === course.id)
                ).length;

                return (
                  <div key={course.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-heading truncate max-w-[70%] font-heading font-bold text-[11px] uppercase tracking-wide">{course.title}</span>
                      <span className="text-muted-foreground font-mono text-[10px]">{count} {language === "en" ? "Enrolled" : "এনরোলকৃত"}</span>
                    </div>
                    <div className="w-full bg-muted h-2 rounded overflow-hidden">
                      <div
                        className="bg-primary h-full rounded transition-all duration-500"
                        style={{
                          width: `${Math.min(100, (count / Math.max(1, studentUsers)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Operational Assets Summary */}
        <div className="rounded-2xl border border-border bg-card p-6 space-y-6 relative blueprint-corners shadow-sm">
          <div className="blueprint-corners-inner" />
          <h3 className="font-heading font-bold text-xs text-heading border-b border-border/60 pb-3 flex items-center gap-2 relative z-10 uppercase tracking-wider">
            <RiShieldCheckLine className="text-primary text-base animate-pulse" />
            <span>{language === "en" ? "Operational Assets Summary" : "অপারেশনাল অ্যাসেট সামারি"}</span>
          </h3>

          <div className="grid grid-cols-2 gap-4 relative z-10">
            <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-0.5 hover:border-primary/20 transition-all duration-300">
              <span className="text-[10px] font-heading font-bold text-muted-foreground uppercase tracking-wider">{language === "en" ? "Total Courses" : "মোট কোর্স"}</span>
              <p className="text-lg font-mono font-bold text-heading">{courses.length}</p>
            </div>

            <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-0.5 hover:border-primary/20 transition-all duration-300">
              <span className="text-[10px] font-heading font-bold text-muted-foreground uppercase tracking-wider">{language === "en" ? "Careers Postings" : "নিয়োগ বিজ্ঞপ্তি"}</span>
              <p className="text-lg font-mono font-bold text-heading">{jobs.length}</p>
            </div>

            <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-0.5 hover:border-primary/20 transition-all duration-300">
              <span className="text-[10px] font-heading font-bold text-muted-foreground uppercase tracking-wider">{language === "en" ? "Chatbot Context" : "চ্যাটবট কনটেক্সট"}</span>
              <p className="text-sm font-heading font-bold text-heading pt-1">{chatbotLoading ? "..." : chatbotActive}</p>
            </div>

            <div className="rounded-xl border border-border bg-muted/10 p-4 space-y-0.5 hover:border-primary/20 transition-all duration-300">
              <span className="text-[10px] font-heading font-bold text-muted-foreground uppercase tracking-wider">{language === "en" ? "Admin Staff" : "অ্যাডমিন স্টাফ"}</span>
              <p className="text-sm font-heading font-bold text-heading pt-1">
                {adminUsers} {language === "en" ? (adminUsers !== 1 ? "Accounts" : "Account") : "টি অ্যাকাউন্ট"}
              </p>
            </div>
          </div>

          <div className="border-t border-border/60 pt-4 relative z-10">
            <h4 className="text-[10px] font-mono font-bold text-heading uppercase tracking-wider mb-2">
              {language === "en" ? "Payment Verification Pipeline" : "পেমেন্ট ভেরিফিকেশন পাইপলাইন"}
            </h4>
            <div className="flex gap-4">
              <span className="px-3.5 py-1.5 rounded-lg bg-green-500/10 border border-green-500/25 text-green-500 text-[10px] font-mono font-bold flex items-center gap-1.5">
                <RiCheckboxCircleLine className="text-xs" /> {language === "en" ? "Approved: " : "অনুমোদিত: "} {approvedPayments}
              </span>
              <span className="px-3.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-500 text-[10px] font-mono font-bold flex items-center gap-1.5 animate-pulse">
                <RiTimeLine className="text-xs" /> {language === "en" ? "Pending: " : "যাচাইাধীন: "} {pendingPayments}
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* System Status section */}
      <div className="rounded-2xl border border-border bg-card p-6 relative blueprint-corners shadow-sm">
        <div className="blueprint-corners-inner" />
        <h2 className="font-heading font-bold text-xs uppercase tracking-wider text-heading mb-4 relative z-10">
          {language === "en" ? "System Status & Environment" : "সিস্টেম স্ট্যাটাস ও পরিবেশ"}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-border/60 relative z-10">
          <div className="space-y-1">
            <span className="text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-wider">{language === "en" ? "Gateway Base URL" : "গেটওয়ে বেস URL"}</span>
            <p className="text-xs font-mono text-primary font-bold truncate">http://localhost:5237/api</p>
          </div>
          <div className="space-y-1 md:pl-6 pt-4 md:pt-0">
            <span className="text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-wider">{language === "en" ? "Storage Engine" : "স্টোরেজ ইঞ্জিন"}</span>
            <p className="text-xs font-heading font-bold text-heading">PostgreSQL (NeonDB)</p>
          </div>
          <div className="space-y-1 md:pl-6 pt-4 md:pt-0">
            <span className="text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-wider">{language === "en" ? "Seeded Database" : "সীডেড ডাটাবেস"}</span>
            <p className="text-xs text-green-600 font-bold flex items-center gap-1.5 uppercase font-heading">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-ping" />
              {language === "en" ? "ONLINE & ACTIVE" : "অনলাইন ও সক্রিয়"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
