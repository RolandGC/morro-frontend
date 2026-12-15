export interface PurchaseSeries {
    id: string;
    company_id: string;
    series: string;
    next_number: number;
    is_active: boolean;
    created_at: string;
    updated_at: string | null;
}

export interface PurchaseSeriesQueryParams {
    page?: number;
    limit?: number;
    company_id?: string;
    series?: string;
    is_active?: boolean;
}

export interface CreatePurchaseSeriesPayload {
    company_id?: string;
    series: string;
    next_number?: number;
    is_active?: boolean;
}

export interface UpdatePurchaseSeriesPayload {
    series?: string;
    next_number?: number;
    is_active?: boolean;
}
