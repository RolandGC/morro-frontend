import { User } from "@/modules/core/user/types/user.types";
import type { Warehouse } from "@/modules/core/warehouses/types/warehouse.types";
import {
    stock_movement_status,
    transfer_type,
} from "@/types/types";
import { Brand } from "../../brands/types/brand.types";

/**
 * Espejo de QueryStockMovementsDto. El backend no admite filtros por fecha,
 * usuario, texto libre ni exportación; el orden es fijo `created_at desc`.
 */
export interface StockMovementQueryParams {
    page?: number;
    limit?: number;
    status?: stock_movement_status;
    transfer_type?: transfer_type;
    company_id?: string;
    source_warehouse_id?: string;
    target_warehouse_id?: string;
}

export interface StockMovementProduct {
    id: string;
    name: string | null;
    model: string | null;
    unit_base: string | null;
    category_id: string | null;
    brand_id: string | null;
    track_stock: true,
    is_active: true,
    created_at: string | null;
    updated_at: string | null;
    brands: Brand | null;
}

export interface StockMovementProductUnit {
    id: string;
    name: string;
    conversion_factor: number | string;
    barcode?: string | null;
}

/**
 * Los decimales de Prisma pueden llegar como string o number.
 * El detalle (`GET /:id`) incluye `products` y `product_units`; el listado no.
 */
export interface StockMovementItem {
    id: string;
    movement_id: string;
    product_id: string | null;
    product_unit_id: string;
    quantity: number | string;
    unit_quantity: number | string;
    unit_cost: number | string | null;
    created_at: string;
    updated_at: string;
    products?: StockMovementProduct | null;
    product_units?: StockMovementProductUnit | null;
}

export interface StockMovement {
    id: string;
    source_warehouse_id: string;
    target_warehouse_id: string;
    source_company_id: string | null;
    target_company_id: string | null;
    transfer_type: transfer_type;
    created_by: string;
    approved_by: string | null;
    status: stock_movement_status;
    notes: string | null;
    created_at: string;
    confirmed_at: string | null;
    updated_at: string;
    company_id: string | null;
    stock_movement_items: StockMovementItem[];
    warehouses_stock_movements_source_warehouse_idTowarehouses?: Warehouse | null;
    warehouses_stock_movements_target_warehouse_idTowarehouses?: Warehouse | null;
    users_stock_movements_created_byTousers?: User | null;
}

/** Espejo de CreateStockMovementDto: origen = almacén elegido, destino = sesión activa. */
export interface CreateStockMovementPayload {
    source_warehouse_id: string;
    target_warehouse_id: string;
    source_company_id: string;
    target_company_id: string;
    notes?: string;
    items: Array<{
        product_id: string;
        product_unit_id: string;
        quantity: number;
    }>;
}
