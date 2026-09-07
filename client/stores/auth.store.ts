import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthResponseDto } from "@/types";

interface AuthState {
  user: Omit<AuthResponseDto, "token"> | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (data: AuthResponseDto) => void;
  updateProfilePicture: (url: string | null) => void;
  updateUser: (data: Partial<Omit<AuthResponseDto, "token">>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: (data) =>
        set({
          token: data.token,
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
      updateProfilePicture: (url) =>
        set((state) => ({
          user: state.user ? { ...state.user, profilePictureUrl: url || undefined } : null,
        })),
      updateUser: (data) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...data } : null,
        })),
      logout: () =>
        set({ user: null, token: null, isAuthenticated: false }),
    }),
    { name: "vdcbd-auth" }
  )
);
