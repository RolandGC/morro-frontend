export interface WarehouseStockRecord {
    id: string;
    company_id: string;
    warehouse_id: string;
    product_id: string;
    quantity: string;
    avg_cost: string;
    min_stock: string | null;
    reorder_point: string | null;
    created_at: string;
    updated_at: string;
    products?: {
        id: string;
        name: string | null;
        model: string | null;
    } | null;
    warehouses?: {
        id: string;
        name: string | null;
    } | null;
}

export interface WarehouseStockQueryParams {
    page?: number;
    limit?: number;
    company_id?: string;
    warehouse_id?: string;
    product_id?: string;
    low_stock?: boolean;
}
