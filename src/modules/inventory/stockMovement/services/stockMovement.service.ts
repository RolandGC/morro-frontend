import apiClient from "@/hooks/useAxios";
import { endpoints } from "@/config/endPoints";
import type { AxiosResponse } from "axios";
import type { PaginationResponse } from "@/types/types";
import type {
    CreateStockMovementPayload,
    StockMovement,
    StockMovementQueryParams,
} from "../types/stockMovement.type";

class StockMovementService {
    async getAll(
        params?: StockMovementQueryParams
    ): Promise<AxiosResponse<PaginationResponse<StockMovement>>> {
        return apiClient.get(endpoints.STOCK_MOVEMENTS.GET_ALL, { params });
    }

    async getById(id: string): Promise<AxiosResponse<StockMovement>> {
        return apiClient.get(`${endpoints.STOCK_MOVEMENTS.GET_BY_ID}/${id}`);
    }

    async create(
        payload: CreateStockMovementPayload
    ): Promise<AxiosResponse<StockMovement>> {
        return apiClient.post(endpoints.STOCK_MOVEMENTS.CREATE, payload);
    }

    async complete(id: string): Promise<AxiosResponse<StockMovement>> {
        return apiClient.post(endpoints.STOCK_MOVEMENTS.COMPLETE(id));
    }

    async cancel(id: string): Promise<AxiosResponse<StockMovement>> {
        return apiClient.post(endpoints.STOCK_MOVEMENTS.CANCEL(id));
    }
}

export const stockMovementService = new StockMovementService();
