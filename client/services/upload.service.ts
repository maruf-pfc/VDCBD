import api from "@/lib/api";
import type { ApiResponse } from "@/types";

export interface FileUploadResponseDto {
  url: string;
  publicId: string;
  format?: string;
}

export const uploadService = {
  uploadFile: (file: File, folder = "victory/projects") => {
    const formData = new FormData();
    formData.append("file", file);
    return api
      .post<ApiResponse<FileUploadResponseDto>>(`/upload?folder=${encodeURIComponent(folder)}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  deleteFile: (publicId: string, isVideo = false) => {
    return api
      .delete<ApiResponse<boolean>>(`/upload?publicId=${encodeURIComponent(publicId)}&isVideo=${isVideo}`)
      .then((r) => r.data);
  },
};
