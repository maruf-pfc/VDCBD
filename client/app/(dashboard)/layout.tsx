"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useMobileDrawer } from "@/hooks/use-mobile-drawer";
import { useTranslation } from "@/hooks/useTranslation";
import {
  RiGraduationCapLine,
  RiDashboardLine,
  RiBookOpenLine,
  RiMedalLine,
  RiLogoutBoxLine,
  RiHomeLine,
  RiCloseLine,
  RiUser3Line,
} from "react-icons/ri";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const getNavItems = (language: string) => [
  { label: language === "en" ? "Overview" : "ওভারভিউ", href: "/dashboard", icon: RiDashboardLine },
  { label: language === "en" ? "My Courses" : "আমার কোর্সসমূহ", href: "/dashboard/courses", icon: RiBookOpenLine },
  { label: language === "en" ? "Certificates" : "সার্টিফিকেট", href: "/dashboard/certificates", icon: RiMedalLine },
  { label: language === "en" ? "Profile & Settings" : "প্রোফাইল ও সেটিংস", href: "/dashboard/profile", icon: RiUser3Line },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, user, logout, mounted } = useAuth();
  const { language } = useTranslation();
  const navItems = getNavItems(language);

  useEffect(() => {
    if (mounted && !isAuthenticated) {
      toast.error(language === "en" ? "Please log in to access your dashboard." : "ড্যাশবোর্ড ব্যবহারের জন্য অনুগ্রহ করে লগইন করুন।");
      router.replace("/auth/login");
    }
  }, [mounted, isAuthenticated, router, language]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const drawerRef = useMobileDrawer(mobileMenuOpen, setMobileMenuOpen, 768);

  if (!mounted || !isAuthenticated) return null;

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans">
      {/* Sidebar (Desktop/Tablet) */}
      <aside className="hidden md:flex w-60 flex-col fixed inset-y-0 border-r border-border bg-card z-40 blueprint-corners">
        <div className="blueprint-corners-inner" />
        {/* Logo */}
        <div className="h-16 flex items-center px-5 border-b border-border shrink-0 relative z-10">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center">
              <RiGraduationCapLine className="text-primary-foreground text-base" />
            </div>
            <span className="font-heading font-bold text-xs text-heading leading-tight">
              {language === "en" ? "Victory Design & Construction" : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}
            </span>
          </Link>
        </div>

        {/* User info */}
        <Link
          href="/dashboard/profile"
          className="px-4 py-4 border-b border-border/60 relative z-10 hover:bg-muted/30 transition-colors block group"
        >
          <div className="flex items-center gap-3">
            {user?.profilePictureUrl ? (
              <img
                src={user.profilePictureUrl}
                alt={user.fullName}
                className="w-9 h-9 rounded-full object-cover shrink-0 border border-primary/30 group-hover:border-primary transition-colors"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0 border border-primary/20 group-hover:border-primary transition-colors">
                {user?.fullName?.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-heading truncate group-hover:text-primary transition-colors">{user?.fullName}</p>
              <p className="text-[10px] text-muted-foreground truncate font-mono">{user?.email}</p>
            </div>
          </div>
        </Link>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 relative z-10">
          {navItems.map(({ label, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-heading font-semibold transition-all duration-200 active:scale-[0.98]",
                pathname === href
                  ? "bg-primary/10 text-primary font-bold shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Icon className="text-base shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Footer actions */}
        <div className="px-3 pb-4 space-y-1 border-t border-border/60 pt-3 relative z-10">
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-heading font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-all active:scale-[0.98]"
          >
            <RiHomeLine className="text-base" /> {language === "en" ? "Back to Site" : "মূল সাইটে যান"}
          </Link>
          <button
            onClick={() => { logout(); router.push("/"); toast.success(language === "en" ? "Logged out successfully." : "সফলভাবে লগআউট করা হয়েছে।"); }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-heading font-semibold text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-all text-left cursor-pointer active:scale-[0.98]"
          >
            <RiLogoutBoxLine className="text-base" /> {language === "en" ? "Logout" : "লগআউট"}
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 inset-x-0 h-14 bg-card border-b border-border flex items-center justify-between px-4 z-40">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 -ml-2 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="dashboard-mobile-nav"
          >
            <RiGraduationCapLine className="text-lg text-primary" />
          </button>
          <span className="font-heading font-bold text-xs text-heading">
            {language === "en" ? "Dashboard" : "ড্যাশবোর্ড"}
          </span>
        </div>
        <button
          onClick={() => { logout(); router.push("/"); }}
          className="text-xs font-medium text-muted-foreground hover:text-foreground transition-all px-3 py-1.5 rounded-lg border border-border cursor-pointer bg-card active:scale-[0.98]"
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
        ref={drawerRef}
        id="dashboard-mobile-nav"
        role="dialog"
        aria-label="Dashboard navigation"
        aria-modal={mobileMenuOpen || undefined}
        inert={!mobileMenuOpen}
        aria-hidden={!mobileMenuOpen}
        className={cn(
          "md:hidden fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-card border-r border-border z-50 flex flex-col transition-transform duration-350 ease-out transform blueprint-corners",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="blueprint-corners-inner" />
        {/* Drawer Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-border shrink-0 relative z-10">
          <Link href="/" className="flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center">
              <RiGraduationCapLine className="text-primary-foreground text-base" />
            </div>
            <span className="font-heading font-bold text-xs text-heading leading-tight">
              {language === "en" ? "Victory Design & Construction" : "ভিক্টরি ডিজাইন অ্যান্ড কনস্ট্রাকশন"}
            </span>
          </Link>
          <button
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            data-drawer-close
            className="p-1 rounded border border-border text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          >
            <RiCloseLine className="text-lg" />
          </button>
        </div>

        {/* User Info Badge */}
        <Link
          href="/dashboard/profile"
          onClick={() => setMobileMenuOpen(false)}
          className="px-6 py-4 border-b border-border bg-muted/20 relative z-10 hover:bg-muted/40 transition-colors block group"
        >
          <div className="flex items-center gap-3">
            {user?.profilePictureUrl ? (
              <img
                src={user.profilePictureUrl}
                alt={user.fullName}
                className="w-9 h-9 rounded-full object-cover shrink-0 border border-primary/30 group-hover:border-primary transition-colors"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0 border border-primary/20 group-hover:border-primary transition-colors">
                {user?.fullName?.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-heading truncate group-hover:text-primary transition-colors">{user?.fullName}</p>
              <p className="text-[10px] text-muted-foreground truncate font-mono">{user?.email}</p>
            </div>
          </div>
        </Link>

        {/* Navigation */}
        <nav
          data-lenis-prevent
          className="flex-1 px-4 py-4 space-y-1 overflow-y-auto overscroll-contain touch-pan-y relative z-10"
        >
          {navItems.map(({ label, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-heading font-semibold transition-all duration-200 active:scale-[0.98]",
                pathname === href
                  ? "bg-primary/10 text-primary font-bold shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Icon className="text-base shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Footer actions */}
        <div className="px-4 pb-6 space-y-1 border-t border-border/60 pt-4 relative z-10">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-heading font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-all active:scale-[0.98]"
          >
            <RiHomeLine className="text-base" /> {language === "en" ? "Back to Site" : "মূল সাইটে যান"}
          </Link>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              logout();
              router.push("/");
              toast.success(language === "en" ? "Logged out successfully." : "সফলভাবে লগআউট করা হয়েছে।");
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-heading font-semibold text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-all text-left cursor-pointer active:scale-[0.98]"
          >
            <RiLogoutBoxLine className="text-base" /> {language === "en" ? "Logout" : "লগআউট"}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 md:ml-60">
        <div className="pt-14 md:pt-0 pb-8 md:pb-0 min-h-screen">
          {children}
        </div>
      </div>
    </div>
  );
}
