import api from "@/lib/api";
import type {
  ApiResponse,
  PaymentResponseDto,
  PaymentRecordDetailDto,
  PaymentSummaryStatsDto,
  PaymentFilterParams,
  PagedResult,
} from "@/types";

export const paymentService = {
  getSummary: (refresh = false) =>
    api
      .get<ApiResponse<PaymentSummaryStatsDto>>(
        `/payment/summary${refresh ? "?refresh=true" : ""}`
      )
      .then((r) => r.data),

  getFilteredPayments: (params: PaymentFilterParams = {}) => {
    const query = new URLSearchParams();
    if (params.pageNumber) query.set("pageNumber", params.pageNumber.toString());
    if (params.pageSize) query.set("pageSize", params.pageSize.toString());
    if (params.search) query.set("search", params.search);
    if (params.status && params.status !== "all") query.set("status", params.status);
    if (params.paymentMethod && params.paymentMethod !== "all") query.set("paymentMethod", params.paymentMethod);
    if (params.courseId && params.courseId !== "all") query.set("courseId", params.courseId);
    if (params.fromDate) query.set("fromDate", params.fromDate);
    if (params.toDate) query.set("toDate", params.toDate);
    if (params.sortBy) query.set("sortBy", params.sortBy);
    if (params.refresh) query.set("refresh", "true");

    const qs = query.toString();
    return api
      .get<ApiResponse<PagedResult<PaymentRecordDetailDto>>>(
        `/payment${qs ? `?${qs}` : ""}`
      )
      .then((r) => r.data);
  },

  getAllPayments: () =>
    api
      .get<ApiResponse<PagedResult<PaymentRecordDetailDto>> | ApiResponse<PaymentRecordDetailDto[]>>("/payment")
      .then((r) => r.data),

  approvePayment: (paymentId: string) =>
    api
      .post<ApiResponse<boolean>>(`/payment/approve/${paymentId}`)
      .then((r) => r.data),

  refundPayment: (paymentId: string) =>
    api
      .post<ApiResponse<boolean>>(`/payment/refund/${paymentId}`)
      .then((r) => r.data),

  requestEnrollment: (data: {
    courseId: string;
    paymentMethod: string;
    transactionId: string;
    phoneNumber: string;
    amount: number;
  }) =>
    api
      .post<ApiResponse<PaymentResponseDto>>("/payment/enroll-request", data)
      .then((r) => r.data),

  initiateSSLCommerz: (courseId: string) =>
    api
      .post<ApiResponse<PaymentResponseDto>>("/payment/sslcommerz/initiate", {
        courseId,
      })
      .then((r) => r.data),
};
