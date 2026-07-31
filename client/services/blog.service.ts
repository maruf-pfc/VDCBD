import api from "@/lib/api";
import type { ApiResponse, BlogPostResponseDto, BlogCommentResponseDto } from "@/types";

export const blogService = {
  getAll: (publishedOnly = true) =>
    api
      .get<ApiResponse<BlogPostResponseDto[]>>(`/blog?publishedOnly=${publishedOnly}`)
      .then((r) => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<BlogPostResponseDto>>(`/blog/${id}`).then((r) => r.data),

  getBySlug: (slug: string) =>
    api.get<ApiResponse<BlogPostResponseDto>>(`/blog/slug/${slug}`).then((r) => r.data),

  create: (data: Record<string, unknown>) =>
    api.post<ApiResponse<BlogPostResponseDto>>("/blog", data).then((r) => r.data),

  update: (id: string, data: Record<string, unknown>) =>
    api.put<ApiResponse<BlogPostResponseDto>>(`/blog/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    api.delete<ApiResponse<boolean>>(`/blog/${id}`).then((r) => r.data),

  addComment: (postId: string, data: { content: string; parentCommentId?: string }) =>
    api.post<ApiResponse<BlogCommentResponseDto>>(`/blog/${postId}/comments`, data).then((r) => r.data),

  deleteComment: (commentId: string) =>
    api.delete<ApiResponse<boolean>>(`/blog/comments/${commentId}`).then((r) => r.data),
};
