"use client";

import { useAuthStore } from "@/stores/auth.store";
import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export function useAuth() {
  const store = useAuthStore();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return {
    user: mounted ? store.user : null,
    token: mounted ? store.token : null,
    isAuthenticated: mounted ? store.isAuthenticated : false,
    login: store.login,
    logout: store.logout,
    mounted,
  };
}
