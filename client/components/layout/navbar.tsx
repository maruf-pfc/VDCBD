"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  RiMenuLine,
  RiCloseLine,
  RiGlobalLine,
  RiArrowDownSLine,
  RiLogoutBoxLine,
  RiSunLine,
  RiMoonLine,
} from "react-icons/ri";
import { useTheme } from "next-themes";
import { useAuth } from "@/hooks/use-auth";
import { useMobileDrawer } from "@/hooks/use-mobile-drawer";
import { useLanguageStore } from "@/stores/language.store";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const { isAuthenticated, user, logout } = useAuth();
  const { language, setLanguage } = useLanguageStore();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerRef = useMobileDrawer(menuOpen, setMenuOpen, 1024);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? (resolvedTheme === "dark" || theme === "dark") : false;

  const toggleTheme = () => {
    const nextTheme = isDark ? "light" : "dark";
    setTheme(nextTheme);
    if (typeof document !== "undefined") {
      document.documentElement.classList.remove(isDark ? "dark" : "light");
      document.documentElement.classList.add(nextTheme);
    }
  };

  const dynamicNavLinks = [
    { label: "Home", href: "/" },
    {
      label: "Projects",
      href: "/projects",
      dropdownItems: [
        { label: "Design Projects", href: "/projects?category=design" },
        { label: "Construction Projects", href: "/projects?category=construction" },
      ],
    },
    {
      label: "Interior",
      href: "/interior",
      dropdownItems: [
        { label: "Design Projects", href: "/interior?category=design" },
        { label: "Construction Projects", href: "/interior?category=construction" },
      ],
    },
    { label: "Web & Software", href: "/web-development" },
    { label: "Trainings", href: "/courses" },
    {
      label: "Resources",
      href: "#",
      dropdownItems: [
        { label: "About Us", href: "/about" },
        { label: "Our Partners", href: "/team" },
        { label: "Careers", href: "/career" },
        { label: "Blogs", href: "/blogs" },
        { label: "Contact", href: "/contact" },
      ],
    },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);



  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-[1000] pointer-events-none transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]">
      <nav
        ref={navRef}
        className={cn(
          "pointer-events-auto transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] flex items-center justify-between",
          scrolled
            ? "mt-3 sm:mt-4 mx-auto w-[94%] max-w-6xl rounded-full bg-background/85 backdrop-blur-xl border border-border/80 shadow-[0_8px_30px_rgb(0,0,0,0.06)] px-4 sm:px-6 h-14"
            : "mt-0 sm:mt-2 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 bg-transparent border-b border-transparent h-16"
        )}
      >
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group active:scale-95 transition-transform duration-200">
          <img src="/logo-transparent.png" alt="VDCBD Logo" className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-contain transition-transform duration-300 group-hover:scale-105" />
          <span className="font-heading font-bold text-base sm:text-lg tracking-tight">
            VDC<span className="text-primary">BD</span>
          </span>
        </Link>

        {/* Desktop Links */}
        <div className="hidden lg:flex items-center gap-1 xl:gap-2">
          {dynamicNavLinks.map((link) => {
            if (link.dropdownItems) {
              const isActive = (link.href !== "#" && pathname.startsWith(link.href)) || 
                               link.dropdownItems.some(item => pathname === item.href);
              return (
                <div key={link.label} className="relative group py-2">
                  <Link
                    href={link.href}
                    className={cn(
                      "px-2.5 xl:px-3 py-1.5 rounded-full text-sm font-semibold tracking-tight transition-all duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] flex items-center gap-1 active:scale-[0.98]",
                      isActive
                        ? "text-primary bg-primary/10"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                    )}
                  >
                    {link.label}
                    <RiArrowDownSLine className="w-3.5 h-3.5 opacity-60 transition-transform duration-300 group-hover:rotate-180" />
                  </Link>
                  {/* Dropdown Menu */}
                  <div className="absolute left-0 mt-2 w-52 rounded-2xl border border-border/80 bg-card/95 backdrop-blur-xl shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] flex flex-col p-1.5 z-50">
                    {link.dropdownItems.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 active:scale-[0.98]",
                          pathname === item.href
                            ? "text-primary bg-primary/10 font-semibold"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                        )}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            }
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-2.5 xl:px-3 py-1.5 rounded-full text-sm font-semibold tracking-tight transition-all duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]",
                  pathname === link.href
                    ? "text-primary bg-primary/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Auth & Language Buttons */}
        <div className="hidden lg:flex items-center gap-2 xl:gap-3">
          {/* Language Switcher Button (Globe Icon Only) */}
          <button
            onClick={() => setLanguage(language === "en" ? "bn" : "en")}
            className="w-9 h-9 rounded-full border border-border/80 bg-card/80 hover:bg-muted text-foreground flex items-center justify-center transition-all duration-200 shadow-xs cursor-pointer active:scale-95 shrink-0"
            title={language === "en" ? "Switch to বাংলা" : "Switch to English"}
            aria-label="Toggle language"
          >
            <RiGlobalLine className="text-primary text-base" />
          </button>

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="w-9 h-9 rounded-full border border-border/80 bg-card/80 hover:bg-muted text-foreground flex items-center justify-center transition-all duration-200 shadow-xs cursor-pointer active:scale-95 shrink-0"
            title={mounted && resolvedTheme === "dark" ? (language === "en" ? "Switch to light mode" : "লাইট মোড চালু করুন") : (language === "en" ? "Switch to dark mode" : "ডার্ক মোড চালু করুন")}
            aria-label="Toggle theme"
          >
            {mounted && resolvedTheme === "dark" ? (
              <RiSunLine className="text-amber-400 text-base" />
            ) : (
              <RiMoonLine className="text-foreground text-base" />
            )}
          </button>

          {isAuthenticated ? (
            <>
              <Link
                href={user?.role === "Admin" ? "/admin" : "/dashboard/profile"}
                className="flex items-center gap-2 px-2.5 py-1 rounded-full hover:bg-muted/70 transition-colors group active:scale-[0.98]"
                title={language === "en" ? "My Profile" : "আমার প্রোফাইল"}
              >
                <img
                  src={user?.profilePictureUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&h=120&q=80"}
                  alt={user?.fullName || "User profile"}
                  className="w-7 h-7 rounded-full object-cover border border-primary/40 group-hover:border-primary shrink-0"
                />
                <span className="hidden xl:inline text-xs xl:text-sm font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                  {user?.fullName?.split(" ")[0]}
                </span>
              </Link>
              {/* Universal Dashboard Button (Admin & Student) */}
              <Link
                href={user?.role === "Admin" ? "/admin" : "/dashboard"}
                className="px-3 xl:px-4 py-1.5 rounded-full bg-primary text-primary-foreground text-xs xl:text-sm font-semibold hover:bg-primary/90 transition-all duration-200 shadow-xs active:scale-[0.98]"
              >
                {language === "en" ? "Dashboard" : "ড্যাশবোর্ড"}
              </Link>
              {/* Logout Icon Button (Replaces text) */}
              <button
                onClick={logout}
                className="w-9 h-9 rounded-full border border-border/80 bg-card/80 hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-600 dark:hover:text-rose-400 text-muted-foreground flex items-center justify-center transition-all duration-200 shadow-xs cursor-pointer active:scale-95 shrink-0"
                title={language === "en" ? "Logout" : "লগআউট"}
                aria-label="Logout"
              >
                <RiLogoutBoxLine className="text-base" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="px-3 py-1.5 rounded-full text-xs xl:text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors active:scale-[0.98]"
              >
                Login
              </Link>
              <Link
                href="/auth/register"
                className="px-3 xl:px-4 py-1.5 rounded-full bg-primary text-primary-foreground text-xs xl:text-sm font-semibold hover:bg-primary/90 transition-all duration-200 shadow-xs active:scale-[0.98]"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Actions (Language Switcher + Theme Toggle + Menu Toggle) */}
        <div className="flex lg:hidden items-center gap-2">
          {/* Language Switcher Button (Globe Icon Only) */}
          <button
            onClick={() => setLanguage(language === "en" ? "bn" : "en")}
            className="w-9 h-9 rounded-full border border-border/80 bg-card hover:bg-muted flex items-center justify-center text-foreground active:scale-95 transition-all shadow-xs cursor-pointer"
            title={language === "en" ? "Switch to বাংলা" : "Switch to English"}
            aria-label="Toggle language"
          >
            <RiGlobalLine className="text-primary text-base" />
          </button>

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="w-9 h-9 rounded-full border border-border/80 bg-card hover:bg-muted flex items-center justify-center text-foreground active:scale-95 transition-all shadow-xs cursor-pointer"
            title={mounted && resolvedTheme === "dark" ? (language === "en" ? "Switch to light mode" : "লাইট মোড চালু করুন") : (language === "en" ? "Switch to dark mode" : "ডার্ক মোড চালু করুন")}
            aria-label="Toggle theme"
          >
            {mounted && resolvedTheme === "dark" ? (
              <RiSunLine className="text-amber-400 text-base" />
            ) : (
              <RiMoonLine className="text-foreground text-base" />
            )}
          </button>

          <button
            className="w-9 h-9 flex flex-col justify-center items-center rounded-full hover:bg-muted text-foreground transition-colors active:scale-95"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            aria-controls="site-mobile-nav"
          >
            <span className={cn("w-4 h-0.5 bg-foreground rounded-full transition-all duration-300", menuOpen ? "rotate-45 translate-y-[2px]" : "-translate-y-1")} />
            <span className={cn("w-4 h-0.5 bg-foreground rounded-full transition-all duration-300", menuOpen ? "-rotate-45 -translate-y-[2px]" : "translate-y-1")} />
          </button>
        </div>
      </nav>
    </header>

      {/* High-Fidelity Mobile Side Drawer */}
      <div
        className={cn(
          "fixed inset-0 z-[9999] transition-opacity duration-300 lg:hidden pointer-events-none",
          menuOpen ? "opacity-100 pointer-events-auto" : "opacity-0"
        )}
      >
        {/* Overlay backdrop */}
        <div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={() => setMenuOpen(false)}
        />
        
        {/* Drawer container */}
        <aside
        ref={drawerRef}
        id="site-mobile-nav"
        role="dialog"
        aria-label="Site navigation"
        aria-modal={menuOpen || undefined}
        inert={!menuOpen}
        aria-hidden={!menuOpen}
          data-lenis-prevent
          className={cn(
            "absolute top-0 right-0 bottom-0 w-80 max-w-[85vw] bg-card border-l border-border flex flex-col shadow-2xl transition-transform duration-300 ease-out z-10",
            menuOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          {/* Pinned Drawer Header */}
          <div className="flex justify-between items-center px-6 py-4 border-b border-border/80 shrink-0 bg-card z-10">
            <span className="font-heading font-bold text-base text-heading tracking-tight">NAVIGATION</span>
            <button
              className="p-1.5 rounded-lg hover:bg-muted text-foreground transition-colors cursor-pointer active:scale-95"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
              data-drawer-close
            >
              <RiCloseLine className="text-xl" />
            </button>
          </div>

          {/* Scrollable Nav Content & Actions */}
          <div
            data-lenis-prevent
            className="flex-1 overflow-y-auto overscroll-contain px-6 py-4 flex flex-col justify-between space-y-6 touch-pan-y"
          >
            <nav className="flex flex-col gap-1">
              {dynamicNavLinks.map((link) => {
                if (link.dropdownItems) {
                  return (
                    <div key={link.label} className="flex flex-col">
                      <span className="block px-4 py-1.5 text-xs font-mono font-bold text-muted-foreground uppercase tracking-wider mt-2">
                        {link.label}
                      </span>
                      <div className="pl-3 border-l border-border ml-4 flex flex-col gap-1 my-1">
                        {link.dropdownItems.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMenuOpen(false)}
                            className={cn(
                              "block px-4 py-2 rounded-md text-sm font-medium transition-colors active:scale-[0.98]",
                              pathname === item.href
                                ? "text-primary bg-primary/10 font-bold"
                                : "text-muted-foreground hover:text-foreground hover:bg-muted"
                            )}
                          >
                            {item.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  );
                }
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "block px-4 py-2.5 rounded-md text-sm font-medium transition-colors active:scale-[0.98]",
                      pathname === link.href
                        ? "text-primary bg-primary/10 font-bold"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="pt-6 border-t border-border/80 flex flex-col gap-3 shrink-0 mt-auto pb-6">
              {isAuthenticated ? (
                <>
                  <Link
                    href={user?.role === "Admin" ? "/admin" : "/dashboard/profile"}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2 rounded-lg bg-muted/40 hover:bg-muted transition-colors group active:scale-[0.98]"
                  >
                    <img
                      src={user?.profilePictureUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&h=120&q=80"}
                      alt={user?.fullName || "User profile"}
                      className="w-8 h-8 rounded-full object-cover border border-primary/40 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-heading truncate">{user?.fullName}</p>
                      <p className="text-xs font-mono text-muted-foreground truncate">{user?.email}</p>
                    </div>
                  </Link>
                  <Link
                    href={user?.role === "Admin" ? "/admin" : "/dashboard"}
                    onClick={() => setMenuOpen(false)}
                    className="block w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold text-center hover:opacity-90 transition-opacity active:scale-[0.98]"
                  >
                    {language === "en" ? "Dashboard" : "ড্যাশবোর্ড"}
                  </Link>
                  <button
                    onClick={() => { logout(); setMenuOpen(false); }}
                    className="w-full py-2.5 rounded-xl border border-border/80 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-600 dark:hover:text-rose-400 text-muted-foreground transition-colors active:scale-[0.98]"
                    title={language === "en" ? "Logout" : "লগআউট"}
                    aria-label="Logout"
                  >
                    <RiLogoutBoxLine className="text-base" />
                    <span>{language === "en" ? "Logout" : "লগআউট"}</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/auth/login"
                    onClick={() => setMenuOpen(false)}
                    className="block w-full py-2.5 rounded-md border border-border text-xs font-bold text-center hover:bg-muted transition-colors active:scale-[0.98]"
                  >
                    Login
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={() => setMenuOpen(false)}
                    className="block w-full py-2.5 rounded-md bg-primary text-primary-foreground text-xs font-bold text-center hover:opacity-90 transition-opacity active:scale-[0.98]"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
