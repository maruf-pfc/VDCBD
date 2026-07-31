import api from "@/lib/api";
import type {
  ApiResponse,
  SeminarResponseDto,
  CreateSeminarDto,
  UpdateSeminarDto,
} from "@/types";

export const seminarService = {
  getAll: (activeOnly = false) =>
    api
      .get<ApiResponse<SeminarResponseDto[]>>(`/seminar?activeOnly=${activeOnly}`)
      .then((r) => r.data),

  getById: (id: string) =>
    api
      .get<ApiResponse<SeminarResponseDto>>(`/seminar/${id}`)
      .then((r) => r.data),

  create: (data: CreateSeminarDto) =>
    api
      .post<ApiResponse<SeminarResponseDto>>("/seminar", data)
      .then((r) => r.data),

  update: (id: string, data: UpdateSeminarDto) =>
    api
      .put<ApiResponse<SeminarResponseDto>>(`/seminar/${id}`, data)
      .then((r) => r.data),

  delete: (id: string) =>
    api
      .delete<ApiResponse<boolean>>(`/seminar/${id}`)
      .then((r) => r.data),
};
