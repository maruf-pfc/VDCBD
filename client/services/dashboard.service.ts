import api from "@/lib/api";
import type {
  ApiResponse,
  AdminDashboardSummaryDto,
  RegistrationAnalyticsDto,
} from "@/types";

export interface VisitorAnalyticsStatus {
  isConfigured: boolean;
  days: number;
  message: string;
}

export const dashboardService = {
  getSummary: (refresh = false) =>
    api
      .get<ApiResponse<AdminDashboardSummaryDto>>(
        `/admin/dashboard/summary${refresh ? "?refresh=true" : ""}`
      )
      .then((r) => r.data),

  getRegistrationAnalytics: (days = 30) =>
    api
      .get<ApiResponse<RegistrationAnalyticsDto[]>>(
        `/admin/dashboard/analytics/registrations?days=${days}`
      )
      .then((r) => r.data),

  getEnrollmentAnalytics: (days = 30) =>
    api
      .get<ApiResponse<RegistrationAnalyticsDto[]>>(
        `/admin/dashboard/analytics/enrollments?days=${days}`
      )
      .then((r) => r.data),

  getVisitorAnalytics: (days = 30) =>
    api
      .get<ApiResponse<VisitorAnalyticsStatus>>(
        `/admin/dashboard/analytics/visitors?days=${days}`
      )
      .then((r) => r.data),
};
