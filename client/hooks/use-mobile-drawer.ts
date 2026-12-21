"use client";

import { useEffect, useRef } from "react";

const focusable = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Keep a mobile overlay out of the page's keyboard flow, and restore its opener.
export function useMobileDrawer(open: boolean, setOpen: (open: boolean) => void, desktopMinWidth: number) {
  const drawerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open || !drawerRef.current) return;
    const drawer = drawerRef.current;
    const desktop = window.matchMedia(`(min-width: ${desktopMinWidth}px)`);
    if (desktop.matches) {
      setOpen(false);
      return;
    }

    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawer.querySelector<HTMLElement>("[data-drawer-close]")?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      } else if (event.key === "Tab") {
        const items = Array.from(drawer.querySelectorAll<HTMLElement>(focusable))
          .filter((item) => item.getClientRects().length > 0);
        const first = items[0];
        const last = items.at(-1);
        if (!first || !last) return;
        const active = document.activeElement;
        if (!drawer.contains(active) || (event.shiftKey && active === first) || (!event.shiftKey && active === last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
    };
    const onResize = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onResize);
      document.body.style.overflow = previousOverflow;
      if (opener?.isConnected && !desktop.matches) opener.focus();
    };
  }, [open, setOpen, desktopMinWidth]);

  return drawerRef;
}
