import apiClient from "@/hooks/useAxios";
import { Purchase, PurchaseDetail, PurchaseQueryParams } from "../types/purchase.types";
import { endpoints } from "@/config/endPoints";
import { AxiosResponse } from "axios";
import { PaginationResponse } from "@/types/types";
import { PurchaseForm } from "../validators/purchaseSchema";

class PurchaseService {
    async getAll(params?: PurchaseQueryParams): Promise<AxiosResponse<PaginationResponse<Purchase>>> {
        const response = await apiClient.get(endpoints.PURCHASES.GET_ALL, {
            params,
        });
        return response;
    }
    async create(purchase: PurchaseForm): Promise<AxiosResponse<Purchase>> {
        const response = await apiClient.post(endpoints.PURCHASES.CREATE, purchase);
        return response;
    }
    async getById(id: string): Promise<AxiosResponse<PurchaseDetail>> {
        const response = await apiClient.get<PurchaseDetail>(`${endpoints.PURCHASES.GET_BY_ID}/${id}`);
        return response;
    }
    async update(
        id: string,
        purchase: Partial<PurchaseForm> & { edit_reason?: string }
    ): Promise<AxiosResponse<Purchase>> {
        const response = await apiClient.patch(`${endpoints.PURCHASES.UPDATE}/${id}`, purchase);
        return response;
    }
    async delete(id: string) {
        const response = await apiClient.delete(`${endpoints.PURCHASES.DELETE}/${id}`);
        return response;
    }
    async complete(id: string){
        const response = await apiClient.post(endpoints.PURCHASES.COMPLETE(id));
        return response;
    }
    async cancel(id: string) {
        const response = await apiClient.post(endpoints.PURCHASES.CANCEL(id));
        return response;
    }
    async getReceipt(id: string, style: "overlay" | "a5" | "thermal" = "overlay") {
        const response = await apiClient.get<{ base64: string; filename: string }>(
            endpoints.PURCHASES.RECEIPT(id),
            {
                params: { formato: "base64", style },
                timeout: 60000,
            }
        );
        return response;
    }
}

export const purchaseService = new PurchaseService();