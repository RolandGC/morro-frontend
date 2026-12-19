import apiClient from "@/hooks/useAxios";
import {
    CancelSalePayload,
    CancelSaleResult,
    CancellationPreview,
    Sale,
    SaleDetail,
    SaleQueryParams,
} from "../types/sale.types";
import { PaginationResponse } from "@/types/types";
import { AxiosResponse } from "axios";
import { endpoints } from "@/config/endPoints";
import { SaleForm, TicketForm } from "../validators/saleSchema";

const SALE_WRITE_TIMEOUT = 60000;

class SaleService {
    async getAll(params?: SaleQueryParams): Promise<AxiosResponse<PaginationResponse<Sale>>> {
        const response = await apiClient.get(endpoints.SALES.GET_ALL, {
            params,
        });
        return response;
    }
    async create(
        sale: SaleForm & { auto_confirm?: boolean }
    ): Promise<AxiosResponse<Sale>> {
        const response = await apiClient.post(endpoints.SALES.CREATE, sale, {
            timeout: SALE_WRITE_TIMEOUT,
        });
        return response;
    }
    async getById(id: string): Promise<AxiosResponse<SaleDetail>> {
        const response = await apiClient.get<SaleDetail>(`${endpoints.SALES.GET_BY_ID}/${id}`);
        return response;
    }
    async update(id: string, sale: Partial<SaleForm>): Promise<AxiosResponse<Sale>> {
        const response = await apiClient.patch(`${endpoints.SALES.UPDATE}/${id}`, sale, {
            timeout: SALE_WRITE_TIMEOUT,
        });
        console.log("Update Sale Response:", response.data); // Debugging line
        return response;

    }
    async delete(id: string) {
        const response = await apiClient.delete(`${endpoints.SALES.DELETE}/${id}`);
        return response;
    }
    async complete(id: string) {
        const response = await apiClient.post(endpoints.SALES.COMPLETE(id), undefined, {
            timeout: SALE_WRITE_TIMEOUT,
        });
        return response;
    }
    async getCancellationPreview(id: string) {
        const response = await apiClient.get<CancellationPreview>(
            endpoints.SALES.CANCELLATION_PREVIEW(id)
        );
        return response;
    }
    async cancel(id: string, payload: CancelSalePayload) {
        const response = await apiClient.post<CancelSaleResult>(
            endpoints.SALES.CANCEL(id),
            payload
        );
        return response;
    }
    async getNoteById(id: string) {
        const response = await apiClient.get(`${endpoints.ORDER_NOTE.GET_BY_ID}/${id}`, {
            timeout: SALE_WRITE_TIMEOUT,
        });
        return response;
    }
    async createTicket(ticket: TicketForm): Promise<AxiosResponse<unknown>> {
        const response = await apiClient.post(endpoints.TICKETS.CREATE, ticket);
        return response;
    }
}

export const saleService = new SaleService();