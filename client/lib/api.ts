import axios from "axios";
import { useAuthStore } from "@/stores/auth.store";

export function getBaseUrl(): string {
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    const isLocal =
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname.startsWith("192.168.") ||
      hostname.startsWith("10.") ||
      hostname.startsWith("172.") ||
      hostname.endsWith(".local");

    if (isLocal) {
      return process.env.NEXT_PUBLIC_LOCAL_API_URL || "http://localhost:5240/api";
    }
  }

  return process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_LOCAL_API_URL || "http://localhost:5240/api";
}

const api = axios.create({
  baseURL: getBaseUrl(),
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

// Attach JWT token and dynamic base URL to every request
api.interceptors.request.use((config) => {
  config.baseURL = getBaseUrl();
  // Large uploads can legitimately outlast the default timeout.
  if (config.data instanceof FormData) config.timeout = 0;
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (token) {
      prom.resolve(token);
    } else {
      prom.reject(error);
    }
  });
  failedQueue = [];
};

// Global response error handling with automatic token refresh
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;

    // Avoid infinite loop if the refresh request itself fails with 401
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !/\/auth\/(login|google-login|register|refresh-token)$/.test(originalRequest.url ?? "")) {
      const authStore = useAuthStore.getState();
      const refreshToken = authStore.refreshToken;

      if (refreshToken) {
        originalRequest._retry = true;
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((newToken) => {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              return api(originalRequest);
            })
            .catch((err) => Promise.reject(err));
        }

        isRefreshing = true;

        try {
          const refreshUrl = `${getBaseUrl()}/auth/refresh-token`;
          const res = await axios.post(refreshUrl, { refreshToken });
          const newAuthData = res.data?.data;

          if (newAuthData?.token && useAuthStore.getState().refreshToken === refreshToken) {
            authStore.setTokens(newAuthData.token, newAuthData.refreshToken);
            authStore.updateUser({ role: newAuthData.role });
            processQueue(null, newAuthData.token);
            originalRequest.headers.Authorization = `Bearer ${newAuthData.token}`;
            return api(originalRequest);
          }
          throw new Error("Invalid refresh response or changed session.");
        } catch (refreshErr) {
          processQueue(refreshErr, null);
          if (useAuthStore.getState().refreshToken === refreshToken) {
            authStore.logout();
            if (typeof window !== "undefined") window.location.href = "/auth/login";
          }
          return Promise.reject(new Error("Session expired. Please log in again."));
        } finally {
          isRefreshing = false;
        }
      }

      // No refresh token available - clear session
      if (authStore.isAuthenticated) {
        authStore.logout();
        if (typeof window !== "undefined") {
          window.location.href = "/auth/login";
        }
      }
      return Promise.reject(new Error("Session expired. Please login again."));
    }

    const message =
      error.response?.data?.message ?? error.message ?? "An error occurred";
    return Promise.reject(new Error(message));
  }
);

export default api;
