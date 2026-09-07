import api from "@/lib/api";
import type { ApiResponse } from "@/types";

export interface UserEnrollmentDto {
  courseId: string;
  courseTitle: string;
  enrolledAt: string;
}

export interface UserDetailDto {
  id: string;
  email: string;
  fullName: string;
  role: string;
  profilePictureUrl?: string;
  isActive: boolean;
  createdAt: string;
  enrolledCourses: UserEnrollmentDto[];
}

export const userService = {
  getProfile: () =>
    api.get<ApiResponse<UserDetailDto>>("/user/me").then((r) => r.data),

  uploadProfilePicture: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api
      .post<ApiResponse<string>>("/user/profile-picture", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })
      .then((r) => r.data);
  },

  deleteProfilePicture: () =>
    api.delete<ApiResponse<boolean>>("/user/profile-picture").then((r) => r.data),

  getAll: () =>
    api.get<ApiResponse<UserDetailDto[]>>("/user").then((r) => r.data),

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
};
