import api from "@/lib/api";
import type { ApiResponse } from "@/types";

export interface UserFilterParams {
  search?: string;
  role?: string;
  status?: string;
  sortBy?: string;
  startDate?: string;
  endDate?: string;
  pageNumber?: number;
  pageSize?: number;
}

export interface UserSummaryDto {
  totalUsers: number;
  studentCount: number;
  instructorCount: number;
  adminCount: number;
  growthRateMonth: number;
}

export interface UserActivityDto {
  id: string;
  type: string;
  title: string;
  description: string;
  timestamp: string;
  icon?: string;
}

export interface UserEnrollmentDto {
  courseId: string;
  courseTitle: string;
  thumbnailUrl?: string;
  instructorName?: string;
  price: number;
  enrolledAt: string;
  completedLessonsCount: number;
  totalLessonsCount: number;
  progressPercentage: number;
  certificateNumber?: string;
  certificateUrl?: string;
  isActive: boolean;
}

export interface UserDetailDto {
  id: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  role: string;
  profilePictureUrl?: string;
  isActive: boolean;
  emailConfirmed: boolean;
  createdAt: string;
  updatedAt?: string;
  userCode: string;
  enrolledCourses: UserEnrollmentDto[];
  activities: UserActivityDto[];
}

export interface PagedUsersResult {
  items: UserDetailDto[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CreateUserDto {
  fullName: string;
  email: string;
  phoneNumber?: string;
  password: string;
  role: string;
  isActive?: boolean;
  profilePictureUrl?: string;
}

export interface UpdateUserDto {
  fullName: string;
  phoneNumber?: string;
  role: string;
  isActive: boolean;
  profilePictureUrl?: string;
}

export const userService = {
  getProfile: () =>
    api.get<ApiResponse<UserDetailDto>>("/user/me").then((r) => r.data),

  getSummary: () =>
    api.get<ApiResponse<UserSummaryDto>>("/user/summary").then((r) => r.data),

  getPaged: (params?: UserFilterParams) =>
    api.get<ApiResponse<PagedUsersResult>>("/user", { params }).then((r) => r.data),

  getAll: () =>
    api.get<ApiResponse<PagedUsersResult>>("/user", { params: { pageSize: 1000 } }).then((r) => {
      // For backward compatibility where callers expect items array
      return {
        ...r.data,
        data: r.data?.data?.items ?? [],
      };
    }),

  getById: (id: string) =>
    api.get<ApiResponse<UserDetailDto>>(`/user/${id}`).then((r) => r.data),

  create: (data: CreateUserDto) =>
    api.post<ApiResponse<UserDetailDto>>("/user", data).then((r) => r.data),

  update: (id: string, data: UpdateUserDto) =>
    api.put<ApiResponse<UserDetailDto>>(`/user/${id}`, data).then((r) => r.data),

  adminResetPassword: (id: string, newPassword: string) =>
    api.post<ApiResponse<boolean>>(`/user/${id}/reset-password`, { newPassword }).then((r) => r.data),

  uploadProfilePicture: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api
      .post<ApiResponse<string>>("/user/profile-picture", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  deleteProfilePicture: () =>
    api.delete<ApiResponse<boolean>>("/user/profile-picture").then((r) => r.data),

  adminUploadProfilePicture: (userId: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api
      .post<ApiResponse<string>>(`/user/${userId}/profile-picture`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  adminDeleteProfilePicture: (userId: string) =>
    api.delete<ApiResponse<boolean>>(`/user/${userId}/profile-picture`).then((r) => r.data),

  bulkUpdateStatus: (userIds: string[], isActive: boolean) =>
    api.post<ApiResponse<boolean>>("/user/bulk-status", { userIds, isActive }).then((r) => r.data),

  bulkDelete: (userIds: string[]) =>
    api.post<ApiResponse<boolean>>("/user/bulk-delete", { userIds }).then((r) => r.data),

  updateRole: (userId: string, role: string) =>
    api.put<ApiResponse<boolean>>(`/user/${userId}/role`, { role }).then((r) => r.data),

  toggleStatus: (userId: string, isActive: boolean) =>
    api.patch<ApiResponse<boolean>>(`/user/${userId}/status`, { isActive }).then((r) => r.data),

  enroll: (userId: string, courseId: string) =>
    api.post<ApiResponse<boolean>>(`/user/${userId}/enroll`, { courseId }).then((r) => r.data),

  unenroll: (userId: string, courseId: string) =>
    api.post<ApiResponse<boolean>>(`/user/${userId}/unenroll`, { courseId }).then((r) => r.data),

  delete: (userId: string) =>
    api.delete<ApiResponse<boolean>>(`/user/${userId}`).then((r) => r.data),

  exportCsv: async (params?: UserFilterParams) => {
    const response = await api.get("/user/export", {
      params,
      responseType: "blob",
    });
    const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `VDCBD_Users_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
};
