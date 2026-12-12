import apiClient from "@/hooks/useAxios";
import { endpoints } from "@/config/endPoints";
import type { PaginationResponse } from "@/types/types";
import type { AxiosResponse } from "axios";
import type {
    WarehouseStockQueryParams,
    WarehouseStockRecord,
} from "../types/warehouseStock.types";

class WarehouseStockService {
    async getAll(
        params: WarehouseStockQueryParams
    ): Promise<AxiosResponse<PaginationResponse<WarehouseStockRecord>>> {
        return apiClient.get(endpoints.WAREHOUSE_STOCK.GET_ALL, { params });
    }
}

export const warehouseStockService = new WarehouseStockService();
