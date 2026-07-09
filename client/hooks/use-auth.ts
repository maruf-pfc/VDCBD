"use client";

import { useAuthStore } from "@/stores/auth.store";
import { useEffect, useState } from "react";

export function useAuth() {
  const store = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return {
    user: mounted ? store.user : null,
    token: mounted ? store.token : null,
    isAuthenticated: mounted ? store.isAuthenticated : false,
    login: store.login,
    logout: store.logout,
    mounted,
  };
}
