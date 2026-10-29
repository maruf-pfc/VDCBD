import api from "@/lib/api";
import type {
  ApiResponse,
  PagedResult,
  SeminarResponseDto,
  SeminarSummaryDto,
  SeminarFilterParams,
  CreateSeminarDto,
  UpdateSeminarDto,
} from "@/types";

export const seminarService = {
  getAll: (activeOnly = false) =>
    api
      .get<ApiResponse<SeminarResponseDto[]>>(`/seminar?activeOnly=${activeOnly}`)
      .then((r) => r.data),

  getSummary: () =>
    api
      .get<ApiResponse<SeminarSummaryDto>>("/seminar/summary")
      .then((r) => r.data),

  getFiltered: (params: SeminarFilterParams) => {
    const query = new URLSearchParams();
    if (params.search) query.set("search", params.search);
    if (params.status && params.status !== "all") query.set("status", params.status);
    if (params.location && params.location !== "all") query.set("location", params.location);
    if (params.type && params.type !== "all") query.set("type", params.type);
    if (params.fromDate) query.set("fromDate", params.fromDate);
    if (params.toDate) query.set("toDate", params.toDate);
    if (params.page) query.set("page", params.page.toString());
    if (params.pageSize) query.set("pageSize", params.pageSize.toString());

    return api
      .get<ApiResponse<PagedResult<SeminarResponseDto>>>(`/seminar/filter?${query.toString()}`)
      .then((r) => r.data);
  },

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
