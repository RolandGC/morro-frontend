import { Category } from "@/modules/core/category/types/category.types";
import { Brand } from "../../brands/types/brand.types";
import { regime } from "@/types/types";
import { WarehouseStock } from "@/modules/core/warehouses/types/warehouse.types";

export interface Product {
    id: string;
    category_id: string;
    brand_id: string;
    name: string;
    model: string;
    brand?: string;
    unit_base: string;
    regime: regime;
    has_igv: boolean;
    track_stock: boolean;
    is_active: boolean;
    unit_price?: number;
    price?: number;
    stock?: number;
    brands: Brand;
    categories: Category;
    created_at: string;
    product_units: ProductUnit[];
    warehouse_stock: WarehouseStock[];
}

export interface ProductUnit {
    id: string;
    name: string,
    conversion_factor: number,
    barcode: string,
    sunat_code?: string | null,
    is_default: boolean,
    created_at: string,
};

export interface ProductDeletionResult {
    id: string;
    name: string | null;
    deletion_type: "physical" | "logical";
    message: string;
    reasons: string[];
    related: {
        product_units: number;
        price_list_items: number;
        warehouse_stock_rows: number;
        stock_total: number;
        sale_items: number;
        purchase_items: number;
        purchase_return_items: number;
        kardex: number;
        lots: number;
        stock_movement_items: number;
        stock_adjustment_items: number;
        stock_comparison_items: number;
    };
    deleted: {
        products: number;
        product_units: number;
        price_list_items: number;
        warehouse_stock_rows: number;
    };
}

export interface ProductQueryParams {
    page?: number | undefined; // default: 1
    limit?: number | undefined; // default: 20
    name?: string | undefined;
    model?: string | undefined;
    brand_id?: string | undefined;
    category_id?: string | undefined;
    warehouse_id?: string | undefined;
    unit_base?: string | undefined;
    regime?: regime | undefined;
    has_igv?: boolean | undefined;
    track_stock?: boolean | undefined;
    is_active?: boolean | undefined;
    include_stock?: boolean | undefined;
    barcode?: string | undefined;
    order?: "asc" | "desc";
}