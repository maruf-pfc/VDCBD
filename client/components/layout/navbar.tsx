"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RiMenuLine, RiCloseLine } from "react-icons/ri";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/useTranslation";

const navLinks = [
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
  { label: "Trainings", href: "/courses" },
  { label: "Career", href: "/career" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const { isAuthenticated, user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const { t, language, setLanguage } = useTranslation();

  const getTranslatedLabel = (label: string) => {
    switch (label) {
      case "Home": return t("nav.home");
      case "Projects": return t("nav.projects");
      case "Interior": return t("nav.interior");
      case "Trainings": return t("nav.trainings");
      case "Career": return t("nav.career");
      case "About": return t("nav.about");
      case "Contact": return t("nav.contact");
      case "Design Projects": return language === "en" ? "Design Projects" : "ডিজাইন প্রজেক্টস";
      case "Construction Projects": return language === "en" ? "Construction Projects" : "কনস্ট্রাকশন প্রজেক্টস";
      default: return label;
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll when mobile menu is open to prevent background scrolling
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <>
      <nav
        ref={navRef}
        className={cn(
          "fixed top-0 left-0 right-0 z-[1000] transition-all duration-300",
          scrolled
            ? "bg-card/90 backdrop-blur-md border-b border-border shadow-sm"
            : "bg-transparent"
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 group">
              <img src="/logo-transparent.png" alt="VDCBD Logo" className="w-8 h-8 rounded object-contain transition-transform group-hover:scale-105" />
              <span className="font-heading font-bold text-base tracking-tight text-heading uppercase">
                VDC<span className="text-primary font-bold">BD</span>
              </span>
            </Link>

            {/* Desktop Links */}
            <div className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => {
                if (link.dropdownItems) {
                  return (
                    <div key={link.label} className="relative group py-2">
                      <Link
                        href={link.href}
                        className={cn(
                          "px-3 py-2 rounded text-xs font-heading font-bold uppercase tracking-wider transition-all duration-200 flex items-center gap-1 cursor-pointer",
                          pathname.startsWith(link.href)
                            ? "text-primary bg-primary/10"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted"
                        )}
                      >
                        {getTranslatedLabel(link.label)}
                        <svg
                          className="w-3.5 h-3.5 opacity-60 transition-transform duration-200 group-hover:rotate-180"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </Link>
                      {/* Dropdown Menu */}
                      <div className="absolute left-0 mt-1.5 w-48 rounded border border-border bg-card shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200 flex flex-col p-1.5 z-50 blueprint-corners">
                        <div className="blueprint-corners-inner" />
                        {link.dropdownItems.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            className="px-3 py-2 rounded text-xs font-heading font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-muted transition-all relative z-10"
                          >
                            {getTranslatedLabel(item.label)}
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
                      "px-3 py-2 rounded text-xs font-heading font-bold uppercase tracking-wider transition-all duration-200",
                      pathname === link.href
                        ? "text-primary bg-primary/10"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    )}
                  >
                    {getTranslatedLabel(link.label)}
                  </Link>
                );
              })}
            </div>

            {/* Auth & Language Buttons */}
            <div className="hidden lg:flex items-center gap-3">
              {/* Language Switcher */}
              <button
                onClick={() => setLanguage(language === "en" ? "bn" : "en")}
                className="px-2.5 py-1.5 rounded border border-border text-[9px] font-mono font-bold hover:bg-muted transition-all uppercase flex items-center gap-1 text-heading tracking-wider cursor-pointer bg-background"
                aria-label="Toggle language"
              >
                <span>🌐</span>
                <span>{language === "en" ? "EN" : "বাং"}</span>
              </button>

              {isAuthenticated ? (
                <>
                  <span className="hidden xl:inline text-xs font-heading font-bold text-muted-foreground uppercase tracking-wider">
                    {language === "en" ? "Hi, " : "হ্যালো, "}{user?.fullName?.split(" ")[0]} 👋
                  </span>
                  {user?.role === "Admin" ? (
                    <Link
                      href="/admin"
                      className="px-4 py-2 rounded bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-all shadow-sm"
                    >
                      {t("nav.adminPanel")}
                    </Link>
                  ) : (
                    <Link
                      href="/dashboard"
                      className="px-4 py-2 rounded bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-all shadow-sm"
                    >
                      {language === "en" ? "Dashboard" : "ড্যাশবোর্ড"}
                    </Link>
                  )}
                  <button
                    onClick={logout}
                    className="px-4 py-2 rounded border border-border text-xs font-heading font-bold uppercase tracking-wider hover:bg-muted transition-all cursor-pointer bg-background"
                  >
                    {t("nav.logout")}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/auth/login"
                    className="px-3 py-2 rounded text-xs font-heading font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {t("nav.login")}
                  </Link>
                  <Link
                    href="/auth/register"
                    className="px-4 py-2 rounded bg-primary text-primary-foreground text-xs font-heading font-bold uppercase tracking-wider hover:opacity-90 transition-all shadow-sm"
                  >
                    {t("nav.getStarted")}
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Right Container */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                onClick={() => setLanguage(language === "en" ? "bn" : "en")}
                className="px-2 py-1 rounded border border-border text-[9px] font-mono font-bold hover:bg-muted transition-all uppercase flex items-center gap-1 text-heading tracking-wider cursor-pointer bg-background"
                aria-label="Toggle language"
              >
                <span>🌐</span>
                <span>{language === "en" ? "EN" : "বাং"}</span>
              </button>
              <button
                className="p-2 rounded hover:bg-muted text-foreground transition-colors cursor-pointer"
                onClick={() => setMenuOpen(true)}
                aria-label="Open navigation menu"
              >
                <RiMenuLine className="text-lg" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* High-Fidelity Mobile Side Drawer */}
      <div
        className={cn(
          "fixed inset-0 z-[9999] transition-opacity duration-300 lg:hidden",
          menuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
      >
        {/* Overlay backdrop */}
        <div
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          onClick={() => setMenuOpen(false)}
        />
        
        {/* Drawer container */}
        <div
          className={cn(
            "absolute top-0 right-0 bottom-0 w-72 bg-card border-l border-border p-6 flex flex-col justify-between shadow-xl transition-transform duration-300 ease-out blueprint-corners",
            menuOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          <div className="blueprint-corners-inner" />
          <div className="space-y-6 relative z-10">
            <div className="flex justify-between items-center pb-4 border-b border-border/60">
              <span className="font-heading font-bold text-xs text-heading uppercase tracking-wider">{t("nav.navigation")}</span>
              <button
                className="p-1 rounded border border-border hover:bg-muted text-foreground transition-colors cursor-pointer"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <RiCloseLine className="text-lg" />
              </button>
            </div>
            
            <nav className="flex flex-col gap-1 max-h-[60vh] overflow-y-auto">
              {navLinks.map((link) => {
                if (link.dropdownItems) {
                  return (
                    <div key={link.label} className="flex flex-col">
                      <Link
                        href={link.href}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          "block px-3 py-2 rounded text-xs font-heading font-bold uppercase tracking-wider transition-colors mt-2",
                          pathname === link.href
                            ? "text-primary bg-primary/10"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted"
                        )}
                      >
                        {getTranslatedLabel(link.label)}
                      </Link>
                      <div className="pl-3 border-l border-border ml-4 flex flex-col gap-1 my-1">
                        {link.dropdownItems.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMenuOpen(false)}
                            className={cn(
                              "block px-3 py-2 rounded text-[10px] font-heading font-bold uppercase tracking-wider transition-colors",
                              pathname === item.href
                                ? "text-primary bg-primary/10"
                                : "text-muted-foreground hover:text-foreground hover:bg-muted"
                            )}
                          >
                            {getTranslatedLabel(item.label)}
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
                      "block px-3 py-2.5 rounded text-xs font-heading font-bold uppercase tracking-wider transition-colors",
                      pathname === link.href
                        ? "text-primary bg-primary/10"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    )}
                  >
                    {getTranslatedLabel(link.label)}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="pt-6 border-t border-border/60 flex flex-col gap-3 relative z-10">
            {isAuthenticated ? (
              <>
                <div className="px-3 text-[9px] font-mono text-muted-foreground uppercase tracking-wider">
                  {language === "en" ? "USER: " : "ইউজার: "}{user?.fullName?.split(" ")[0]}
                </div>
                {user?.role === "Admin" ? (
                  <Link
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="block w-full py-2.5 rounded bg-primary text-primary-foreground text-xs font-heading font-bold text-center hover:opacity-90 transition-opacity uppercase tracking-wider"
                  >
                    {t("nav.adminPanel")}
                  </Link>
                ) : (
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="block w-full py-2.5 rounded bg-primary text-primary-foreground text-xs font-heading font-bold text-center hover:opacity-90 transition-opacity uppercase tracking-wider"
                  >
                    {language === "en" ? "Student Dashboard" : "স্টুডেন্ট ড্যাশবোর্ড"}
                  </Link>
                )}
                <button
                  onClick={() => { logout(); setMenuOpen(false); }}
                  className="w-full py-2.5 rounded border border-border text-xs font-heading font-bold text-center hover:bg-muted transition-colors cursor-pointer bg-background uppercase tracking-wider"
                >
                  {t("nav.logout")}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  onClick={() => setMenuOpen(false)}
                  className="block w-full py-2.5 rounded border border-border text-xs font-heading font-bold text-center hover:bg-muted transition-colors uppercase tracking-wider bg-background"
                >
                  {t("nav.login")}
                </Link>
                <Link
                  href="/auth/register"
                  onClick={() => setMenuOpen(false)}
                  className="block w-full py-2.5 rounded bg-primary text-primary-foreground text-xs font-heading font-bold text-center hover:opacity-90 transition-opacity uppercase tracking-wider"
                >
                  {t("nav.getStarted")}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
