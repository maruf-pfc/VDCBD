import api from "@/lib/api";
import type { ApiResponse, ServiceResponseDto } from "@/types";

export const serviceService = {
  getAll: (publishedOnly = true) =>
    api
      .get<ApiResponse<ServiceResponseDto[]>>(`/service?publishedOnly=${publishedOnly}`)
      .then((r) => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<ServiceResponseDto>>(`/service/${id}`).then((r) => r.data),

  create: (data: Partial<ServiceResponseDto>) =>
    api.post<ApiResponse<ServiceResponseDto>>("/service", data).then((r) => r.data),

  update: (id: string, data: Partial<ServiceResponseDto>) =>
    api.put<ApiResponse<ServiceResponseDto>>(`/service/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    api.delete<ApiResponse<boolean>>(`/service/${id}`).then((r) => r.data),
};
