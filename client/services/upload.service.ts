import api from "@/lib/api";
import type { ApiResponse } from "@/types";

export interface FileUploadResponseDto {
  url: string;
  publicId: string;
  format?: string;
  originalFileName?: string;
  resourceType?: string;
  bytes?: number;
  duration?: number;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
}

export interface BulkUploadResponseDto {
  jobId: string;
  status: "Processing" | "Completed" | "CompletedWithErrors" | "Failed";
  totalFiles: number;
  processedFiles: number;
  failedFiles: number;
  progressPercentage: number;
  results: FileUploadResponseDto[];
  errors: string[];
  progressUrl: string;
  streamUrl: string;
}

export const uploadService = {
  uploadFile: (file: File, folder = "general") => {
    const formData = new FormData();
    formData.append("file", file);
    return api
      .post<ApiResponse<FileUploadResponseDto>>(`/upload?folder=${encodeURIComponent(folder)}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  uploadVideo: (file: File, folder = "videos") => {
    const formData = new FormData();
    formData.append("file", file);
    return api
      .post<ApiResponse<FileUploadResponseDto>>(`/upload/video?folder=${encodeURIComponent(folder)}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  uploadBulk: async (
    files: File[],
    folder = "general",
    onProgress?: (progress: BulkUploadResponseDto) => void
  ): Promise<BulkUploadResponseDto> => {
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    const response = await api.post<ApiResponse<BulkUploadResponseDto>>(
      `/upload/bulk?folder=${encodeURIComponent(folder)}&async=true`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );

    const initialJob = response.data.data;
    if (!initialJob || !initialJob.jobId) {
      throw new Error(response.data.message || "Failed to initialize upload job.");
    }

    if (onProgress) {
      onProgress(initialJob);

      // Connect to Server-Sent Events stream for smooth progress bar updates
      return new Promise<BulkUploadResponseDto>((resolve) => {
        const streamUrl = `${api.defaults.baseURL || "/api"}${initialJob.streamUrl}`;
        const eventSource = new EventSource(streamUrl);

        eventSource.onmessage = (event) => {
          try {
            const data: BulkUploadResponseDto = JSON.parse(event.data);
            onProgress(data);
            if (data.status === "Completed" || data.status === "CompletedWithErrors" || data.status === "Failed") {
              eventSource.close();
              resolve(data);
            }
          } catch {
            // ignore parse errors
          }
        };

        eventSource.onerror = () => {
          eventSource.close();
          // Fallback to polling once if SSE drops
          uploadService.getJobStatus(initialJob.jobId).then((r) => {
            if (r.data) resolve(r.data);
            else resolve(initialJob);
          });
        };
      });
    }

    return initialJob;
  },

  getJobStatus: (jobId: string) => {
    return api.get<ApiResponse<BulkUploadResponseDto>>(`/upload/jobs/${encodeURIComponent(jobId)}`).then((r) => r.data);
  },

  searchAssets: (query = "", resourceType = "video", folder = "videos") => {
    return api
      .get<ApiResponse<FileUploadResponseDto[]>>(
        `/upload/search?query=${encodeURIComponent(query)}&resourceType=${encodeURIComponent(resourceType)}&folder=${encodeURIComponent(folder)}`
      )
      .then((r) => r.data);
  },

  deleteFile: (publicId: string, isVideo = false) => {
    return api
      .delete<ApiResponse<boolean>>(`/upload?publicId=${encodeURIComponent(publicId)}&isVideo=${isVideo}`)
      .then((r) => r.data);
  },
};
