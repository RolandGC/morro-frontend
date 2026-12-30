import type { User } from "@/modules/core/user/types/user.types";
import type { Warehouse } from "@/modules/core/warehouses/types/warehouse.types";
import type { Product } from "@/modules/inventory/products/types/produc.type";
import type { movement_type, reference_type } from "@/types/types";

export type KardexMovementType = movement_type;
export type KardexReferenceType = reference_type;

export interface KardexQueryParams {
    page?: number;
    limit?: number;
    company_id?: string;
    warehouse_id?: string;
    product_id?: string;
    movement_type?: KardexMovementType;
    date_from?: string;
    date_to?: string;
}

export interface KardexSaleReference {
    id: string;
    sale_date: string | null;
    order_note_series: string | null;
    order_note_number: number | null;
}

/**
 * Fila real de `kardex`. Los decimales de Prisma se serializan como string en
 * JSON, por eso se tipan como unión con número.
 */
export interface KardexEntry {
    id: string;
    company_id: string;
    product_id: string | null;
    warehouse_id: string | null;
    movement_type: KardexMovementType | null;
    quantity_in: number | string | null;
    quantity_out: number | string | null;
    stock_before: number | string | null;
    stock_after: number | string | null;
    unit_cost: number | string | null;
    avg_cost_before: number | string | null;
    avg_cost_after: number | string | null;
    reference_id: string | null;
    reference_type: KardexReferenceType | null;
    created_by: string | null;
    created_at: string;
    updated_at: string | null;
    products?: Product | null;
    warehouses?: Warehouse | null;
    users?: User | null;
    sale?: KardexSaleReference | null;
}
