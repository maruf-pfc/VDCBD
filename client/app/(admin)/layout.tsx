"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useMobileDrawer } from "@/hooks/use-mobile-drawer";
import { useTranslation } from "@/hooks/useTranslation";
import { useTheme } from "next-themes";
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
  RiRobotLine,
  RiCloseLine,
  RiSettings4Line,
  RiQuestionLine,
  RiCalendarEventLine,
  RiTeamLine,
  RiFolderVideoLine,
  RiArticleLine,
  RiHeartLine,
  RiSearchLine,
  RiNotification3Line,
  RiArrowLeftRightLine,
  RiUser3Line,
  RiSunLine,
  RiMoonLine,
} from "react-icons/ri";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface AdminNavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

const getAdminNavItems = (language: string): AdminNavItem[] => [
  { label: language === "en" ? "Overview" : "সংক্ষিপ্ত বিবরণ", href: "/admin", icon: RiDashboardLine },
  { label: language === "en" ? "Verify Payments" : "পেমেন্ট যাচাইকরণ", href: "/admin/payments", icon: RiShieldCheckLine },
  { label: language === "en" ? "Manage Seminars" : "সেমিনারসমূহ নিয়ন্ত্রণ", href: "/admin/seminars", icon: RiCalendarEventLine },
  { label: language === "en" ? "Manage Courses" : "কোর্সসমূহ নিয়ন্ত্রণ", href: "/admin/courses", icon: RiBookOpenLine },
  { label: language === "en" ? "Media Library" : "মিডিয়া লাইব্রেরি", href: "/admin/media", icon: RiFolderVideoLine },
  { label: language === "en" ? "Manage Blogs" : "ব্লগসমূহ নিয়ন্ত্রণ", href: "/admin/blogs", icon: RiArticleLine },
  { label: language === "en" ? "Manage Projects" : "প্রজেক্টসমূহ নিয়ন্ত্রণ", href: "/admin/projects", icon: RiBuildingLine },
  { label: language === "en" ? "Manage Services" : "সার্ভিসসমূহ নিয়ন্ত্রণ", href: "/admin/services", icon: RiSettings4Line },
  { label: language === "en" ? "Manage Partners" : "পার্টনারগণ নিয়ন্ত্রণ", href: "/admin/partners", icon: RiTeamLine },
  { label: language === "en" ? "Manage FAQs" : "এফএকিউসমূহ নিয়ন্ত্রণ", href: "/admin/faqs", icon: RiQuestionLine },
  { label: language === "en" ? "Manage Reviews" : "রিভিউসমূহ নিয়ন্ত্রণ", href: "/admin/feedbacks", icon: RiHeartLine },
  { label: language === "en" ? "Manage Careers" : "নিয়োগ বিজ্ঞপ্তি নিয়ন্ত্রণ", href: "/admin/careers", icon: RiBriefcaseLine },
  { label: language === "en" ? "Chatbot Context" : "চ্যাটবট কনটেক্সট", href: "/admin/chatbot-context", icon: RiRobotLine },
  { label: language === "en" ? "Manage Users" : "ব্যবহারকারীগণ নিয়ন্ত্রণ", href: "/admin/users", icon: RiUserLine },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, user, logout, mounted } = useAuth();
  const { language } = useTranslation();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const adminNavItems = getAdminNavItems(language);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const drawerRef = useMobileDrawer(mobileMenuOpen, setMobileMenuOpen, 768);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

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

  // Close menus on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchDropdownOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!mounted || !isAuthenticated || user?.role !== "Admin") return null;

  const filteredNav = searchQuery.trim()
    ? adminNavItems.filter((item) =>
        item.label.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const adminName = user?.fullName || "Admin";
  const adminRole = user?.role === "Admin" ? "Administrator" : user?.role || "Administrator";
  const adminAvatar = user?.profilePictureUrl || "/partners/Md. Maruf Sarker.png";

  const isDark = mounted ? (resolvedTheme === "dark" || theme === "dark") : false;

  const toggleTheme = () => {
    const nextTheme = isDark ? "light" : "dark";
    setTheme(nextTheme);
    if (typeof document !== "undefined") {
      document.documentElement.classList.remove(isDark ? "dark" : "light");
      document.documentElement.classList.add(nextTheme);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F4F8] dark:bg-[#0A121D] text-[#0F172A] dark:text-slate-100 font-sans">
      {/* ── Desktop Sidebar (Reference Dark Teal Styling) ── */}
      <aside
        className={cn(
          "hidden md:flex flex-col fixed inset-y-0 left-0 bg-[#0C1B29] border-r border-[#14283A] text-slate-300 z-40 transition-all duration-300 ease-in-out select-none",
          sidebarCollapsed ? "w-20" : "w-64"
        )}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 shrink-0 border-b border-[#14283A]/80">
          <Link href="/admin" className="flex items-center gap-3 min-w-0">
            <img
              src="/logo-transparent.png"
              alt="VDCBD Logo"
              className="w-8 h-8 object-contain shrink-0"
            />
            {!sidebarCollapsed && (
              <div className="flex items-center gap-1.5 whitespace-nowrap min-w-0">
                <span className="font-heading font-extrabold text-base tracking-tight text-white">
                  VDCBD
                </span>
                <span className="text-sm font-semibold text-slate-300">
                  Admin
                </span>
              </div>
            )}
          </Link>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700/50">
          {adminNavItems.map(({ label, href, icon: Icon }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                title={sidebarCollapsed ? label : undefined}
                className={cn(
                  "group flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-heading font-medium transition-all duration-150 active:scale-[0.99]",
                  isActive
                    ? "bg-[#135C7C] text-white font-bold shadow-xs shadow-[#135C7C]/40"
                    : "text-slate-300 hover:text-white hover:bg-white/[0.06]"
                )}
              >
                <div
                  className={cn(
                    "flex items-center justify-center shrink-0 w-6 h-6 rounded-lg transition-colors",
                    isActive ? "text-white" : "text-slate-400 group-hover:text-white"
                  )}
                >
                  <Icon className="text-lg shrink-0" />
                </div>
                {!sidebarCollapsed && (
                  <span className="truncate">{label}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="p-3 border-t border-[#14283A]/80 space-y-1 shrink-0">
          <Link
            href="/"
            title={sidebarCollapsed ? (language === "en" ? "Back to Site" : "মূল সাইট") : undefined}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-heading font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-all"
          >
            <RiArrowLeftRightLine className="text-base text-slate-400 shrink-0" />
            {!sidebarCollapsed && <span>{language === "en" ? "Back to Site" : "মূল সাইট"}</span>}
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/");
              toast.success(language === "en" ? "Logged out successfully." : "লগআউট সফল হয়েছে।");
            }}
            title={sidebarCollapsed ? (language === "en" ? "Logout" : "লগআউট") : undefined}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-heading font-medium text-slate-300 hover:text-rose-400 hover:bg-rose-500/10 transition-all text-left cursor-pointer"
          >
            <RiLogoutBoxLine className="text-base text-rose-400/80 shrink-0" />
            {!sidebarCollapsed && <span>{language === "en" ? "Logout" : "লগআউট"}</span>}
          </button>
        </div>
      </aside>

      {/* ── Main Layout Wrapper ── */}
      <div
        className={cn(
          "min-h-screen flex flex-col transition-all duration-300 ease-in-out",
          sidebarCollapsed ? "md:pl-20" : "md:pl-64"
        )}
      >
        {/* ── Top Navigation Bar (Crisp White Matching Reference) ── */}
        <header className="sticky top-0 z-30 h-16 bg-white dark:bg-[#0E1A27] border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
          {/* Left: Sidebar Toggle & Search Input */}
          <div className="flex items-center gap-3 sm:gap-4 flex-1 max-w-xl">
            {/* Desktop Collapse Toggle */}
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden md:flex p-2 rounded-xl text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle sidebar width"
              title="Toggle sidebar"
            >
              <RiMenuLine className="text-lg" />
            </button>

            {/* Mobile Drawer Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Open mobile menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="admin-mobile-nav"
            >
              <RiMenuLine className="text-lg" />
            </button>

            {/* Search Input with Quick Navigation */}
            <div ref={searchRef} className="relative flex-1 max-w-md">
              <div className="flex items-center w-full rounded-full bg-[#F4F6F9] dark:bg-slate-800/80 border border-transparent focus-within:border-[#135C7C]/40 focus-within:bg-white dark:focus-within:bg-slate-800 focus-within:ring-2 focus-within:ring-[#135C7C]/10 px-4 py-2 transition-all">
                <RiSearchLine className="text-slate-400 text-base shrink-0 mr-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchDropdownOpen(true);
                  }}
                  onFocus={() => setSearchDropdownOpen(true)}
                  placeholder={language === "en" ? "Search here..." : "সার্চ করুন..."}
                  className="w-full bg-transparent text-xs sm:text-sm text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSearchDropdownOpen(false);
                    }}
                    className="text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    <RiCloseLine className="text-sm" />
                  </button>
                )}
              </div>

              {/* Quick Jump Search Dropdown */}
              {searchDropdownOpen && searchQuery.trim() && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden z-50 p-2 animate-in fade-in-50 duration-150">
                  <div className="text-[11px] font-bold text-slate-400 px-3 py-1 uppercase tracking-wider">
                    Quick Navigation
                  </div>
                  {filteredNav.length > 0 ? (
                    <div className="space-y-0.5">
                      {filteredNav.map((item) => {
                        const ItemIcon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => {
                              setSearchQuery("");
                              setSearchDropdownOpen(false);
                            }}
                            className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-[#135C7C]/10 hover:text-[#135C7C] transition-colors"
                          >
                            <ItemIcon className="text-base text-slate-400" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="px-3 py-4 text-center text-xs text-slate-400 font-medium">
                      No matching navigation routes
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Theme Toggle, Notifications & User Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Theme Toggle (Light / Dark) */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-full text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title={isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
              aria-label="Toggle Theme"
            >
              {isDark ? <RiSunLine className="text-lg text-amber-400" /> : <RiMoonLine className="text-lg text-slate-600" />}
            </button>

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="relative p-2 rounded-full text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="View notifications"
              >
                <RiNotification3Line className="text-xl" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-4 z-50 animate-in fade-in-50 duration-150">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 mb-2">
                    <span className="font-heading font-bold text-xs text-[#0F172A] dark:text-white">
                      Notifications
                    </span>
                    <span className="text-[10px] text-[#135C7C] font-semibold bg-[#135C7C]/10 px-2 py-0.5 rounded-full">
                      Real-time
                    </span>
                  </div>
                  <div className="py-2 text-center text-xs text-slate-500">
                    System is running normally. All background tasks and payment hooks are active.
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Badge */}
            <div ref={profileRef} className="relative pl-1">
              <button
                type="button"
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex items-center gap-3 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
              >
                <img
                  src={adminAvatar}
                  alt={adminName}
                  className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700 shadow-xs"
                />
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white leading-tight">
                    {adminName}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium leading-tight">
                    {adminRole}
                  </span>
                </div>
              </button>

              {/* Profile Dropdown */}
              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-2 z-50 animate-in fade-in-50 duration-150">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                    <p className="text-xs font-bold text-[#0F172A] dark:text-white truncate">{adminName}</p>
                    <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                  </div>
                  <Link
                    href="/dashboard/profile"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <RiUser3Line className="text-base text-slate-400" />
                    <span>My Profile</span>
                  </Link>
                  <Link
                    href="/"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <RiHomeLine className="text-base text-slate-400" />
                    <span>Back to Site</span>
                  </Link>
                  <div className="border-t border-slate-100 dark:border-slate-800 my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      logout();
                      router.push("/");
                      toast.success("Logged out successfully.");
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors text-left cursor-pointer"
                  >
                    <RiLogoutBoxLine className="text-base text-rose-500" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── Main Page Content ── */}
        <main className="flex-1 min-w-0">
          {children}
        </main>
      </div>

      {/* ── Mobile Drawer ── */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 md:hidden"
        />
      )}

      <aside
        ref={drawerRef}
        id="admin-mobile-nav"
        role="dialog"
        aria-label="Admin navigation"
        aria-modal={mobileMenuOpen || undefined}
        inert={!mobileMenuOpen}
        aria-hidden={!mobileMenuOpen}
        className={cn(
          "fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-[#0C1B29] border-r border-[#14283A] text-slate-300 z-[60] flex flex-col transition-transform duration-300 ease-out md:hidden overflow-hidden",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-[#14283A]/80 shrink-0">
          <Link href="/admin" className="flex items-center gap-3" onClick={() => setMobileMenuOpen(false)}>
            <img src="/logo-transparent.png" alt="Logo" className="w-8 h-8 object-contain" />
            <span className="font-heading font-extrabold text-base tracking-tight text-white">
              VDCBD <span className="font-semibold text-slate-300">Admin</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            data-drawer-close
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <RiCloseLine className="text-xl" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {adminNavItems.map(({ label, href, icon: Icon }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-heading font-medium transition-all duration-150",
                  isActive
                    ? "bg-[#135C7C] text-white font-bold shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-white/[0.06]"
                )}
              >
                <Icon className="text-lg shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#14283A]/80 space-y-1 shrink-0">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-heading font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-all"
          >
            <RiArrowLeftRightLine className="text-base text-slate-400 shrink-0" />
            <span>{language === "en" ? "Back to Site" : "মূল সাইট"}</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              logout();
              router.push("/");
              toast.success("Logged out.");
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-heading font-medium text-rose-400 hover:bg-rose-500/10 transition-all text-left cursor-pointer"
          >
            <RiLogoutBoxLine className="text-base text-rose-400 shrink-0" />
            <span>{language === "en" ? "Logout" : "লগআউট"}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
