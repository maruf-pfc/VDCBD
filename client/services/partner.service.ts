import api from "@/lib/api";
import type { ApiResponse, PartnerResponseDto, CreatePartnerDto } from "@/types";

export const partnerService = {
  getAll: (category?: string, activeOnly = true) => {
    const params = new URLSearchParams();
    if (category) params.append("category", category);
    params.append("activeOnly", activeOnly.toString());
    return api
      .get<ApiResponse<PartnerResponseDto[]>>(`/partner?${params.toString()}`)
      .then((r) => r.data);
  },

  getById: (id: string) =>
    api.get<ApiResponse<PartnerResponseDto>>(`/partner/${id}`).then((r) => r.data),

  create: (data: CreatePartnerDto) =>
    api.post<ApiResponse<PartnerResponseDto>>("/partner", data).then((r) => r.data),

  update: (id: string, data: Partial<CreatePartnerDto>) =>
    api.put<ApiResponse<PartnerResponseDto>>(`/partner/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    api.delete<ApiResponse<boolean>>(`/partner/${id}`).then((r) => r.data),
};
