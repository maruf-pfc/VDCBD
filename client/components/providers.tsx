"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/components/theme-provider";
import { SmoothScrollProvider } from "@/components/smooth-scroll-provider";
import { Toaster } from "sonner";
import { useState, useEffect } from "react";
import { useLanguageStore } from "@/stores/language.store";

export function Providers({ children }: { children: React.ReactNode }) {
  const language = useLanguageStore((state) => state.language);

  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("lang", language);
    if (language === "bn") {
      html.classList.add("lang-bn");
    } else {
      html.classList.remove("lang-bn");
    }
  }, [language]);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5, // 5 minutes
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SmoothScrollProvider>
          {children}
          <Toaster
            position="top-right"
            richColors
            expand
            closeButton
            toastOptions={{
              style: { fontFamily: "var(--font-sans)" },
            }}
          />
        </SmoothScrollProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
