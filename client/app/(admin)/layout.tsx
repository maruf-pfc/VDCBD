"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "@/hooks/useTranslation";
import {
  RiGraduationCapLine,
  RiDashboardLine,
  RiBookOpenLine,
  RiBuildingLine,
  RiLogoutBoxLine,
  RiHomeLine,
  RiShieldCheckLine,
  RiUserLine,
  RiBriefcaseLine,
  RiDoubleQuotesL,
  RiRobotLine,
  RiCloseLine,
} from "react-icons/ri";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const getAdminNavItems = (language: string) => [
  { label: language === "en" ? "Overview" : "সংক্ষিপ্ত বিবরণ", href: "/admin", icon: RiDashboardLine },
  { label: language === "en" ? "Verify Payments" : "পেমেন্ট যাচাইকরণ", href: "/admin/payments", icon: RiShieldCheckLine },
  { label: language === "en" ? "Manage Courses" : "কোর্সসমূহ নিয়ন্ত্রণ", href: "/admin/courses", icon: RiBookOpenLine },
  { label: language === "en" ? "Manage Projects" : "প্রজেক্টসমূহ নিয়ন্ত্রণ", href: "/admin/projects", icon: RiBuildingLine },
  { label: language === "en" ? "Manage Reviews" : "রিভিউসমূহ নিয়ন্ত্রণ", href: "/admin/feedbacks", icon: RiDoubleQuotesL },
  { label: language === "en" ? "Manage Careers" : "নিয়োগ বিজ্ঞপ্তি নিয়ন্ত্রণ", href: "/admin/careers", icon: RiBriefcaseLine },
  { label: language === "en" ? "Chatbot Context" : "চ্যাটবট কনটেক্সট", href: "/admin/chatbot-context", icon: RiRobotLine },
  { label: language === "en" ? "Manage Users" : "ব্যবহারকারীগণ নিয়ন্ত্রণ", href: "/admin/users", icon: RiUserLine },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, user, logout, mounted } = useAuth();
  const { language } = useTranslation();
  const adminNavItems = getAdminNavItems(language);

  useEffect(() => {
    if (!mounted) return;

    if (!isAuthenticated) {
      toast.error(language === "en" ? "Please log in to access the Admin Panel." : "অ্যাডমিন প্যানেল ব্যবহারের জন্য অনুগ্রহ করে লগইন করুন।");
      router.replace("/auth/login");
      return;
    }

    if (user?.role !== "Admin") {
      toast.error(language === "en" ? "Access denied. Admin role required." : "প্রবেশাধিকার নেই। অ্যাডমিন অনুমতি প্রয়োজন।");
      router.replace("/dashboard");
    }
  }, [mounted, isAuthenticated, user, router, language]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!mounted || !isAuthenticated || user?.role !== "Admin") return null;

  return (
    <div className="flex min-h-screen bg-[#FAFAFA] text-foreground font-sans">
      {/* Admin Sidebar (Desktop/Tablet) */}
      <aside className="hidden md:flex w-64 flex-col fixed inset-y-0 border-r border-border bg-card z-40 blueprint-corners">
        <div className="blueprint-corners-inner" />
        {/* Logo */}
        <div className="h-16 flex items-center px-6 border-b border-border shrink-0 relative z-10">
          <Link href="/" className="flex items-center gap-2">
            <img
              src="/logo-transparent.png"
              alt="Logo"
              className="w-8 h-8 object-contain"
            />
            <span className="font-heading font-bold text-xs uppercase tracking-wider text-heading">
              VDCBD <span className="text-primary font-bold">{language === "en" ? "Admin" : "অ্যাডমিন"}</span>
            </span>
          </Link>
        </div>

        {/* User Info Badge */}
        <div className="px-4 py-4 border-b border-border bg-muted/20 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0 border border-primary/25">
              {user?.fullName?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-heading truncate">{user?.fullName}</p>
              <span className="inline-block px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20 text-[9px] font-mono font-bold text-primary uppercase mt-0.5">
                {user?.role}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 relative z-10 overflow-y-auto">
          {adminNavItems.map(({ label, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded text-xs font-heading font-bold uppercase tracking-wider transition-all",
                pathname === href
                  ? "bg-primary/10 text-primary border-l-2 border-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Icon className="text-base shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Bottom actions */}
        <div className="px-3 pb-4 space-y-1 border-t border-border pt-3 relative z-10">
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2 rounded text-xs font-heading font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
          >
            <RiHomeLine className="text-base" /> {language === "en" ? "Back to Main Site" : "মূল সাইটে যান"}
          </Link>
          <button
            onClick={() => {
              logout();
              router.push("/");
              toast.success(language === "en" ? "Successfully logged out." : "সফলভাবে লগআউট করা হয়েছে।");
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded text-xs font-heading font-bold uppercase tracking-wider text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-all text-left cursor-pointer"
          >
            <RiLogoutBoxLine className="text-base" /> {language === "en" ? "Logout" : "লগআউট"}
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="md:hidden fixed top-0 inset-x-0 h-14 bg-card border-b border-border flex items-center justify-between px-4 z-40">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 -ml-2 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            aria-label="Open navigation menu"
          >
            <RiGraduationCapLine className="text-lg text-primary" />
          </button>
          <span className="font-heading font-bold text-xs uppercase tracking-wider text-heading">
            VDCBD {language === "en" ? "Admin" : "অ্যাডমিন"}
          </span>
        </div>
        <button
          onClick={() => {
            logout();
            router.push("/");
            toast.success(language === "en" ? "Successfully logged out." : "সফলভাবে লগআউট করা হয়েছে।");
          }}
          className="text-[10px] font-mono font-bold uppercase text-muted-foreground hover:text-foreground transition-colors px-2.5 py-1 rounded border border-border cursor-pointer bg-background"
        >
          {language === "en" ? "Logout" : "লগআউট"}
        </button>
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="md:hidden fixed inset-0 bg-black/40 backdrop-blur-sm z-50 transition-opacity duration-300"
        />
      )}

      {/* Mobile Slide-Over Drawer */}
      <aside
        className={cn(
          "md:hidden fixed inset-y-0 left-0 w-72 bg-card border-r border-border z-50 flex flex-col transition-transform duration-350 ease-out transform blueprint-corners",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="blueprint-corners-inner" />
        {/* Drawer Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-border shrink-0 relative z-10">
          <Link href="/" className="flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
            <img
              src="/logo-transparent.png"
              alt="Logo"
              className="w-8 h-8 object-contain"
            />
            <span className="font-heading font-bold text-xs uppercase tracking-wider text-heading leading-tight">
              VDCBD <span className="text-primary font-bold">{language === "en" ? "Admin" : "অ্যাডমিন"}</span>
            </span>
          </Link>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-1 rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          >
            <RiCloseLine className="text-lg" />
          </button>
        </div>

        {/* User Info Badge */}
        <div className="px-6 py-4 border-b border-border bg-muted/20 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0 border border-primary/25">
              {user?.fullName?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-heading truncate">{user?.fullName}</p>
              <span className="inline-block px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20 text-[9px] font-mono font-bold text-primary uppercase mt-0.5">
                {user?.role}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation items */}
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto relative z-10">
          {adminNavItems.map(({ label, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded text-xs font-heading font-bold uppercase tracking-wider transition-all",
                pathname === href
                  ? "bg-primary/10 text-primary border-l-2 border-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Icon className="text-base shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Bottom actions */}
        <div className="px-4 pb-6 space-y-1 border-t border-border pt-4 relative z-10">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2 rounded text-xs font-heading font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
          >
            <RiHomeLine className="text-base" /> {language === "en" ? "Back to Main Site" : "মূল সাইটে যান"}
          </Link>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              logout();
              router.push("/");
              toast.success(language === "en" ? "Successfully logged out." : "সফলভাবে লগআউট করা হয়েছে।");
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded text-xs font-heading font-bold uppercase tracking-wider text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-all text-left cursor-pointer"
          >
            <RiLogoutBoxLine className="text-base" /> {language === "en" ? "Logout" : "লগআউট"}
          </button>
        </div>
      </aside>

      {/* Main content viewport */}
      <div className="flex-1 md:ml-64">
        <div className="pt-14 md:pt-0 pb-8 md:pb-0 min-h-screen">
          {children}
        </div>
      </div>
    </div>
  );
}
