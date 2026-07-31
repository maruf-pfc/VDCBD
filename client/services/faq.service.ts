import api from "@/lib/api";
import type { ApiResponse, FaqResponseDto } from "@/types";

export const faqService = {
  getAll: (publishedOnly = true) =>
    api
      .get<ApiResponse<FaqResponseDto[]>>(`/faq?publishedOnly=${publishedOnly}`)
      .then((r) => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<FaqResponseDto>>(`/faq/${id}`).then((r) => r.data),

  create: (data: Record<string, unknown>) =>
    api.post<ApiResponse<FaqResponseDto>>("/faq", data).then((r) => r.data),

  update: (id: string, data: Record<string, unknown>) =>
    api.put<ApiResponse<FaqResponseDto>>(`/faq/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    api.delete<ApiResponse<boolean>>(`/faq/${id}`).then((r) => r.data),
};
