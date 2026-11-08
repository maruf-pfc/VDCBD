import api from "@/lib/api";
import type {
  ApiResponse,
  AuthResponseDto,
  LoginRequestDto,
  RegisterRequestDto,
  GoogleLoginRequestDto,
  ChangePasswordRequestDto,
} from "@/types";

export const authService = {
  register: (data: RegisterRequestDto) =>
    api.post<ApiResponse<AuthResponseDto>>("/auth/register", data).then((r) => r.data),

  login: (data: LoginRequestDto) =>
    api.post<ApiResponse<AuthResponseDto>>("/auth/login", data).then((r) => r.data),

  googleLogin: (data: GoogleLoginRequestDto) =>
    api.post<ApiResponse<AuthResponseDto>>("/auth/google-login", data).then((r) => r.data),

  forgotPassword: (email: string) =>
    api.post<ApiResponse<string>>("/auth/forgot-password", { email }).then((r) => r.data),

  resetPassword: (data: { email: string; token: string; newPassword: string }) =>
    api.post<ApiResponse<string>>("/auth/reset-password", data).then((r) => r.data),

  changePassword: (data: ChangePasswordRequestDto) =>
    api.post<ApiResponse<boolean>>("/auth/change-password", data).then((r) => r.data),

  refreshToken: (refreshToken: string) =>
    api.post<ApiResponse<AuthResponseDto>>("/auth/refresh-token", { refreshToken }).then((r) => r.data),

  revokeToken: (refreshToken: string) =>
    api.post<ApiResponse<boolean>>("/auth/revoke-token", { refreshToken }).then((r) => r.data),

  verifyEmail: (data: { email: string; token: string }) =>
    api.post<ApiResponse<boolean>>("/auth/verify-email", data).then((r) => r.data),

  resendVerification: (email: string) =>
    api.post<ApiResponse<string>>("/auth/resend-verification", { email }).then((r) => r.data),
};
