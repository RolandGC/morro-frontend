import type { AxiosResponse } from "axios";

import { endpoints } from "@/config/endPoints";
import apiClient from "@/hooks/useAxios";
import type { PaginationResponse } from "@/types/types";

import type { BackupJob, BackupQueryParams } from "../types/backup.types";

class BackupService {
  async getAll(
    params?: BackupQueryParams
  ): Promise<AxiosResponse<PaginationResponse<BackupJob>>> {
    return apiClient.get(endpoints.BACKUPS.GET_ALL, { params });
  }

  async getById(id: string): Promise<AxiosResponse<BackupJob>> {
    return apiClient.get(endpoints.BACKUPS.GET_BY_ID(id));
  }

  async create(): Promise<AxiosResponse<BackupJob>> {
    return apiClient.post(endpoints.BACKUPS.CREATE);
  }

  async download(id: string): Promise<AxiosResponse<Blob>> {
    return apiClient.get(endpoints.BACKUPS.DOWNLOAD(id), {
      responseType: "blob",
      timeout: 10 * 60 * 1000,
    });
  }
}

export const backupService = new BackupService();
