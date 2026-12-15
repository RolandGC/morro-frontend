import apiClient from "@/hooks/useAxios";
import { endpoints } from "@/config/endPoints";
import type { AxiosResponse } from "axios";
import type { PaginationResponse } from "@/types/types";
import type {
    CreatePurchaseSeriesPayload,
    PurchaseSeries,
    PurchaseSeriesQueryParams,
    UpdatePurchaseSeriesPayload,
} from "../types/purchaseSeries.types";

class PurchaseSeriesService {
    async getAll(
        params?: PurchaseSeriesQueryParams
    ): Promise<AxiosResponse<PaginationResponse<PurchaseSeries>>> {
        const response = await apiClient.get(endpoints.PURCHASE_SERIES.GET_ALL, {
            params,
        });
        return response;
    }

    async create(
        payload: CreatePurchaseSeriesPayload
    ): Promise<AxiosResponse<PurchaseSeries>> {
        const response = await apiClient.post(
            endpoints.PURCHASE_SERIES.CREATE,
            payload
        );
        return response;
    }

    async update(
        id: string,
        payload: UpdatePurchaseSeriesPayload
    ): Promise<AxiosResponse<PurchaseSeries>> {
        const response = await apiClient.patch(
            `${endpoints.PURCHASE_SERIES.UPDATE}/${id}`,
            payload
        );
        return response;
    }

    async remove(id: string): Promise<AxiosResponse<PurchaseSeries>> {
        const response = await apiClient.delete(
            `${endpoints.PURCHASE_SERIES.DELETE}/${id}`
        );
        return response;
    }
}

export const purchaseSeriesService = new PurchaseSeriesService();
