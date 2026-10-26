import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthResponseDto } from "@/types";

interface AuthState {
  user: Omit<AuthResponseDto, "token" | "refreshToken"> | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  login: (data: AuthResponseDto) => void;
  setTokens: (token: string, refreshToken?: string | null) => void;
  updateProfilePicture: (url: string | null) => void;
  updateUser: (data: Partial<Omit<AuthResponseDto, "token" | "refreshToken">>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      login: (data) =>
        set({
          token: data.token,
          refreshToken: data.refreshToken || null,
          user: { 
            id: data.id || data.userId, 
            userId: data.userId || data.id, 
            email: data.email, 
            fullName: data.fullName, 
            role: data.role,
            profilePictureUrl: data.profilePictureUrl
          },
          isAuthenticated: true,
        }),
      setTokens: (token, refreshToken) =>
        set((state) => ({
          token,
          refreshToken: refreshToken !== undefined ? refreshToken : state.refreshToken,
        })),
      updateProfilePicture: (url) =>
        set((state) => ({
          user: state.user ? { ...state.user, profilePictureUrl: url || undefined } : null,
        })),
      updateUser: (data) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...data } : null,
        })),
      logout: () =>
        set({ user: null, token: null, refreshToken: null, isAuthenticated: false }),
    }),
    { name: "vdcbd-auth" }
  )
);
