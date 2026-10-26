"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useTranslation } from "@/hooks/useTranslation";
import {
  RiMenuLine,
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
  RiSettings4Line,
  RiQuestionLine,
  RiCalendarEventLine,
  RiTeamLine,
  RiFolderVideoLine,
} from "react-icons/ri";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const getAdminNavItems = (language: string) => [
  { label: language === "en" ? "Overview" : "সংক্ষিপ্ত বিবরণ", href: "/admin", icon: RiDashboardLine },
  { label: language === "en" ? "Verify Payments" : "পেমেন্ট যাচাইকরণ", href: "/admin/payments", icon: RiShieldCheckLine },
  { label: language === "en" ? "Manage Seminars" : "সেমিনারসমূহ নিয়ন্ত্রণ", href: "/admin/seminars", icon: RiCalendarEventLine },
  { label: language === "en" ? "Manage Courses" : "কোর্সসমূহ নিয়ন্ত্রণ", href: "/admin/courses", icon: RiBookOpenLine },
  { label: language === "en" ? "Media Library" : "মিডিয়া লাইব্রেরি", href: "/admin/media", icon: RiFolderVideoLine },
  { label: language === "en" ? "Manage Blogs" : "ব্লগসমূহ নিয়ন্ত্রণ", href: "/admin/blogs", icon: RiBookOpenLine },
  { label: language === "en" ? "Manage Projects" : "প্রজেক্টসমূহ নিয়ন্ত্রণ", href: "/admin/projects", icon: RiBuildingLine },
  { label: language === "en" ? "Manage Services" : "সার্ভিসসমূহ নিয়ন্ত্রণ", href: "/admin/services", icon: RiSettings4Line },
  { label: language === "en" ? "Manage Partners" : "পার্টনারগণ নিয়ন্ত্রণ", href: "/admin/partners", icon: RiTeamLine },
  { label: language === "en" ? "Manage FAQs" : "এফএকিউসমূহ নিয়ন্ত্রণ", href: "/admin/faqs", icon: RiQuestionLine },
  { label: language === "en" ? "Manage Reviews" : "রিভিউসমূহ নিয়ন্ত্রণ", href: "/admin/feedbacks", icon: RiDoubleQuotesL },
  { label: language === "en" ? "Manage Careers" : "নিয়োগ বিজ্ঞপ্তি নিয়ন্ত্রণ", href: "/admin/careers", icon: RiBriefcaseLine },
  { label: language === "en" ? "Chatbot Context" : "চ্যাটবট কনটেক্সট", href: "/admin/chatbot-context", icon: RiRobotLine },
  { label: language === "en" ? "Manage Users" : "ব্যবহারকারীগণ নিয়ন্ত্রণ", href: "/admin/users", icon: RiUserLine },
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
      toast.error(language === "en" ? "Access denied. Admin role required." : "প্রবেশাধিকার নেই। অ্যাডমিন অনুমতি প্রয়োজন।");
      router.replace("/dashboard");
    }
  }, [mounted, isAuthenticated, user, router, language]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!mounted || !isAuthenticated || user?.role !== "Admin") return null;

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">

      {/* ── Desktop Fixed Sidebar (hidden on mobile) ── */}
      <aside className="hidden md:flex w-64 flex-col fixed inset-y-0 left-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground z-40 overflow-hidden">
        {/* Logo */}
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border shrink-0">
          <Link href="/" className="flex items-center gap-2">
            <img src="/logo-transparent.png" alt="Logo" className="w-8 h-8 object-contain" />
            <span className="font-heading font-bold text-xs uppercase tracking-wider text-sidebar-foreground">
              VDCBD <span className="text-secondary font-bold">{language === "en" ? "Admin" : "অ্যাডমিন"}</span>
            </span>
          </Link>
        </div>

        {/* User Info Badge */}
        <Link
          href="/dashboard/profile"
          className="px-4 py-4 border-b border-sidebar-border bg-sidebar-accent/30 hover:bg-sidebar-accent/60 transition-colors block group"
          title={language === "en" ? "My Profile & Settings" : "আমার প্রোফাইল ও সেটিংস"}
        >
          <div className="flex items-center gap-3">
            {user?.profilePictureUrl ? (
              <img
                src={user.profilePictureUrl}
                alt={user.fullName}
                className="w-9 h-9 rounded-full object-cover shrink-0 border border-secondary/40 group-hover:border-secondary transition-colors"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-secondary/20 flex items-center justify-center text-sidebar-foreground font-bold text-sm shrink-0 border border-secondary/30 group-hover:border-secondary transition-colors">
                {user?.fullName?.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-sidebar-foreground truncate group-hover:text-secondary transition-colors">{user?.fullName}</p>
              <span className="inline-block px-1.5 py-0.5 rounded bg-secondary/20 border border-secondary/30 text-[9px] font-mono font-bold text-secondary uppercase mt-0.5">
                {user?.role}
              </span>
            </div>
          </div>
        </Link>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {adminNavItems.map(({ label, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-heading font-semibold transition-all duration-200 active:scale-[0.98]",
                pathname === href
                  ? "bg-secondary/20 text-white font-bold shadow-xs"
                  : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
            >
              <Icon className="text-base shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Bottom actions */}
        <div className="px-3 pb-4 space-y-1 border-t border-sidebar-border pt-3">
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-heading font-semibold text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-all active:scale-[0.98]"
          >
            <RiHomeLine className="text-base" /> {language === "en" ? "Back to Site" : "মূল সাইটে যান"}
          </Link>
          <button
            onClick={() => { logout(); router.push("/"); toast.success(language === "en" ? "Logged out." : "লগআউট হয়েছে।"); }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-heading font-semibold text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/10 transition-all text-left cursor-pointer active:scale-[0.98]"
          >
            <RiLogoutBoxLine className="text-base" /> {language === "en" ? "Logout" : "লগআউট"}
          </button>
        </div>
      </aside>

      {/* ── Main wrapper — offset right of sidebar on desktop ── */}
      <div className="md:pl-64">

        {/* Mobile Top Bar */}
        <div className="md:hidden fixed top-0 left-0 right-0 h-14 bg-sidebar text-sidebar-foreground border-b border-sidebar-border flex items-center justify-between px-4 z-40 shadow-md">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 rounded text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 cursor-pointer"
              aria-label="Open menu"
            >
              <RiMenuLine className="text-xl" />
            </button>
            <span className="font-heading font-bold text-xs uppercase tracking-wider text-sidebar-foreground">
              VDCBD <span className="text-secondary font-bold">{language === "en" ? "Admin" : "অ্যাডমিন"}</span>
            </span>
          </div>
          <button
            onClick={() => { logout(); router.push("/"); }}
            className="text-[10px] font-mono font-bold uppercase text-sidebar-foreground/80 hover:text-sidebar-foreground px-2.5 py-1 rounded border border-sidebar-border cursor-pointer bg-sidebar-accent/30"
          >
            {language === "en" ? "Logout" : "লগআউট"}
          </button>
        </div>

        {/* Mobile Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 md:hidden"
          />
        )}

        {/* Mobile Slide-Over Drawer */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 w-72 bg-sidebar text-sidebar-foreground border-r border-sidebar-border z-[60] flex flex-col transition-transform duration-300 ease-out md:hidden overflow-hidden",
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          {/* Drawer Header */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-sidebar-border shrink-0">
            <Link href="/" className="flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
              <img src="/logo-transparent.png" alt="Logo" className="w-8 h-8 object-contain" />
              <span className="font-heading font-bold text-xs uppercase tracking-wider text-sidebar-foreground">
                VDCBD <span className="text-secondary font-bold">{language === "en" ? "Admin" : "অ্যাডমিন"}</span>
              </span>
            </Link>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded border border-sidebar-border text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 cursor-pointer"
            >
              <RiCloseLine className="text-lg" />
            </button>
          </div>

          {/* Drawer User Info */}
          <Link
            href="/dashboard/profile"
            onClick={() => setMobileMenuOpen(false)}
            className="px-6 py-4 border-b border-sidebar-border bg-sidebar-accent/30 hover:bg-sidebar-accent/60 transition-colors block group"
          >
            <div className="flex items-center gap-3">
              {user?.profilePictureUrl ? (
                <img
                  src={user.profilePictureUrl}
                  alt={user.fullName}
                  className="w-9 h-9 rounded-full object-cover shrink-0 border border-secondary/40 group-hover:border-secondary transition-colors"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-secondary/20 flex items-center justify-center text-sidebar-foreground font-bold text-sm shrink-0 border border-secondary/30 group-hover:border-secondary transition-colors">
                  {user?.fullName?.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-sidebar-foreground truncate group-hover:text-secondary transition-colors">{user?.fullName}</p>
                <span className="inline-block px-1.5 py-0.5 rounded bg-secondary/20 border border-secondary/30 text-[9px] font-mono font-bold text-secondary uppercase mt-0.5">
                  {user?.role}
                </span>
              </div>
            </div>
          </Link>

          {/* Drawer Nav */}
          <nav
            data-lenis-prevent
            className="flex-1 px-4 py-4 space-y-1 overflow-y-auto overscroll-contain touch-pan-y"
          >
            {adminNavItems.map(({ label, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-heading font-semibold transition-all duration-200 active:scale-[0.98]",
                  pathname === href
                    ? "bg-secondary/20 text-white font-bold"
                    : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                )}
              >
                <Icon className="text-base shrink-0" />
                {label}
              </Link>
            ))}
          </nav>

          {/* Drawer Bottom */}
          <div className="px-4 pb-6 space-y-1 border-t border-sidebar-border pt-4">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-heading font-semibold text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-all active:scale-[0.98]"
            >
              <RiHomeLine className="text-base" /> {language === "en" ? "Back to Site" : "মূল সাইটে যান"}
            </Link>
            <button
              onClick={() => { setMobileMenuOpen(false); logout(); router.push("/"); }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-heading font-semibold text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/10 transition-all text-left cursor-pointer active:scale-[0.98]"
            >
              <RiLogoutBoxLine className="text-base" /> {language === "en" ? "Logout" : "লগআউট"}
            </button>
          </div>
        </aside>

        {/* Page content — padded below mobile top bar */}
        <main className="pt-14 md:pt-0 min-h-screen">
          {children}
        </main>
      </div>
    </div>
  );
}
