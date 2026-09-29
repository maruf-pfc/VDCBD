import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "./auth.store";
import type { AuthResponseDto } from "@/types";

const authResponse: AuthResponseDto = {
  token: "access-token",
  id: "user-id",
  email: "student@vdcbd.com",
  fullName: "Student User",
  role: "Student",
  profilePictureUrl: "https://cdn.example.com/avatar.png",
};

describe("auth store", () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({ user: null, token: null, isAuthenticated: false });
  });

  it("stores the token and normalized user identity on login", () => {
    useAuthStore.getState().login(authResponse);

    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.token).toBe("access-token");
    expect(state.user).toMatchObject({
      id: "user-id",
      userId: "user-id",
      email: "student@vdcbd.com",
      fullName: "Student User",
      role: "Student",
      profilePictureUrl: "https://cdn.example.com/avatar.png",
    });
  });

  it("updates profile data without dropping the token", () => {
    useAuthStore.getState().login(authResponse);

    useAuthStore.getState().updateProfilePicture(null);
    useAuthStore.getState().updateUser({ fullName: "Updated Student" });

    const state = useAuthStore.getState();
    expect(state.token).toBe("access-token");
    expect(state.user?.fullName).toBe("Updated Student");
    expect(state.user?.profilePictureUrl).toBeUndefined();
  });

  it("clears auth state on logout", () => {
    useAuthStore.getState().login(authResponse);

    useAuthStore.getState().logout();

    expect(useAuthStore.getState()).toMatchObject({
      user: null,
      token: null,
      isAuthenticated: false,
    });
  });
});
