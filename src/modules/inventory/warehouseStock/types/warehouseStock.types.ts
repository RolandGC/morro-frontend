import type { Category } from "@/modules/core/category/types/category.types";
import type {
    Warehouse,
    WarehouseStock,
} from "@/modules/core/warehouses/types/warehouse.types";
import type { Brand } from "@/modules/inventory/brands/types/brand.types";

export interface WarehouseStockProduct {
    id: string;
    name: string | null;
    model: string | null;
    brands: Brand | null;
    categories: Category | null;
}

export interface WarehouseStockRecord extends WarehouseStock {
    products?: WarehouseStockProduct | null;
    warehouses?: Pick<Warehouse, "id" | "name"> | null;
}

export interface WarehouseStockQueryParams {
    page?: number;
    limit?: number;
    company_id?: string;
    warehouse_id?: string;
    product_id?: string;
    search?: string;
    low_stock?: boolean;
}
