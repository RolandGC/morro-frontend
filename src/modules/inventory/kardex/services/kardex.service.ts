import { endpoints } from "@/config/endPoints";
import apiClient from "@/hooks/useAxios";
import type { AxiosResponse } from "axios";
import type { PaginationResponse } from "@/types/types";
import type { KardexEntry, KardexQueryParams } from "../types/kardex.types";

class KardexService {
    async getAll(
        params?: KardexQueryParams
    ): Promise<AxiosResponse<PaginationResponse<KardexEntry>>> {
        const response = await apiClient.get(endpoints.KARDEX.GET_ALL, {
            params,
        });

        return response;
    }

    async getById(id: string): Promise<AxiosResponse<KardexEntry>> {
        const response = await apiClient.get(
            `${endpoints.KARDEX.GET_BY_ID}/${id}`
        );

        return response;
    }
}

export const kardexService = new KardexService();
