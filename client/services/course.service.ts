import api from "@/lib/api";
import type {
  ApiResponse,
  PagedResult,
  CourseResponseDto,
  CourseSummaryDto,
  CourseFilterParams,
  ModuleResponseDto,
  FeedbackResponseDto,
  CreateFeedbackDto,
  VideoLessonSummaryDto,
  ReorderModulesDto,
  ReorderLessonsDto,
  UpdateResourceLinkDto,
} from "@/types";

export const courseService = {
  getAll: (publishedOnly = true) =>
    api.get<ApiResponse<CourseResponseDto[]>>(`/course?publishedOnly=${publishedOnly}`).then((r) => r.data),

  getSummary: () =>
    api.get<ApiResponse<CourseSummaryDto>>("/course/summary").then((r) => r.data),

  getAdminCourses: (params: CourseFilterParams = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.append("search", params.search);
    if (params.status && params.status !== "all") query.append("status", params.status);
    if (params.instructor && params.instructor !== "all") query.append("instructor", params.instructor);
    if (params.sortBy) query.append("sortBy", params.sortBy);
    if (params.pageNumber) query.append("pageNumber", params.pageNumber.toString());
    if (params.pageSize) query.append("pageSize", params.pageSize.toString());
    return api.get<ApiResponse<PagedResult<CourseResponseDto>>>(`/course/admin?${query.toString()}`).then((r) => r.data);
  },

  getEnrolled: () =>
    api.get<ApiResponse<CourseResponseDto[]>>("/course/enrolled").then((r) => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<CourseResponseDto>>(`/course/${id}`).then((r) => r.data),

  getModules: (courseId: string) =>
    api.get<ApiResponse<ModuleResponseDto[]>>(`/coursemodule/course/${courseId}`).then((r) => r.data),

  create: (data: Partial<CourseResponseDto>) =>
    api.post<ApiResponse<CourseResponseDto>>("/course", data).then((r) => r.data),

  update: (id: string, data: Partial<CourseResponseDto>) =>
    api.put<ApiResponse<CourseResponseDto>>(`/course/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    api.delete<ApiResponse<boolean>>(`/course/${id}`).then((r) => r.data),

  // Module Operations
  createModule: (data: { courseId: string; title: string; description?: string; order: number; isPublished: boolean }) =>
    api.post<ApiResponse<ModuleResponseDto>>("/coursemodule", data).then((r) => r.data),

  updateModule: (id: string, data: { title: string; description?: string; order: number; isPublished: boolean }) =>
    api.put<ApiResponse<ModuleResponseDto>>(`/coursemodule/${id}`, data).then((r) => r.data),

  deleteModule: (id: string) =>
    api.delete<ApiResponse<boolean>>(`/coursemodule/${id}`).then((r) => r.data),

  reorderModules: (data: ReorderModulesDto) =>
    api.put<ApiResponse<boolean>>("/coursemodule/reorder", data).then((r) => r.data),

  // Lesson Operations
  addLesson: (data: { moduleId: string; title: string; videoUrl?: string; order: number; durationInSeconds: number; isPublished: boolean }) =>
    api.post<ApiResponse<VideoLessonSummaryDto>>("/coursemodule/lessons", data).then((r) => r.data),

  updateLesson: (id: string, data: { title: string; videoUrl?: string; order: number; durationInSeconds: number; isPublished: boolean }) =>
    api.put<ApiResponse<VideoLessonSummaryDto>>(`/coursemodule/lessons/${id}`, data).then((r) => r.data),

  deleteLesson: (id: string) =>
    api.delete<ApiResponse<boolean>>(`/coursemodule/lessons/${id}`).then((r) => r.data),

  reorderLessons: (data: ReorderLessonsDto) =>
    api.put<ApiResponse<boolean>>("/coursemodule/lessons/reorder", data).then((r) => r.data),

  // Resource Operations
  addResourceLink: (data: { moduleId: string; title: string; url: string; type: string }) =>
    api.post<ApiResponse<boolean>>("/coursemodule/resources", data).then((r) => r.data),

  updateResourceLink: (id: string, data: UpdateResourceLinkDto) =>
    api.put<ApiResponse<boolean>>(`/coursemodule/resources/${id}`, data).then((r) => r.data),

  deleteResourceLink: (id: string) =>
    api.delete<ApiResponse<boolean>>(`/coursemodule/resources/${id}`).then((r) => r.data),

  // Feedback Operations
  submitFeedback: (data: CreateFeedbackDto) =>
    api.post<ApiResponse<FeedbackResponseDto>>("/coursefeedback", data).then((r) => r.data),

  getPublicFeedbacks: (courseId: string) =>
    api.get<ApiResponse<FeedbackResponseDto[]>>(`/coursefeedback/course/${courseId}`).then((r) => r.data),

  getPublicFeedbacksAll: () =>
    api.get<ApiResponse<FeedbackResponseDto[]>>("/coursefeedback/public").then((r) => r.data),

  getAdminFeedbacks: () =>
    api.get<ApiResponse<FeedbackResponseDto[]>>("/coursefeedback/admin").then((r) => r.data),

  updateFeedbackSentiment: (id: string, sentiment: string) =>
    api.put<ApiResponse<FeedbackResponseDto>>(`/coursefeedback/admin/${id}/sentiment`, { sentiment }).then((r) => r.data),
};
