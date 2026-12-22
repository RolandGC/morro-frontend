import { purchase_status } from "@/types/types";
import { Supplier } from "../../suppliers/types/suppliers.types";
import { Company } from "@/modules/core/companies/types/company.type";
import { Warehouse } from "@/modules/core/warehouses/types/warehouse.types";
import { Currency } from "@/modules/finances/currency/types/currency.types";
import { User } from "@/modules/core/user/types/user.types";
import { Product, ProductUnit } from "@/modules/inventory/products/types/produc.type";


export interface PurchaseEditContext {
  is_confirmed: boolean;
  has_confirmed_returns: boolean;
  pending_returns_count: number;
  inventory_affected: boolean;
}

export interface PurchaseInventoryAdjustment {
  product_id: string;
  product_name: string | null;
  old_base_quantity: number;
  new_base_quantity: number;
  quantity_before: number;
  quantity_after: number;
  avg_cost_before: number;
  avg_cost_after: number;
  old_purchase_value: number;
  new_purchase_value: number;
  stock_value_before: number;
  stock_value_after: number;
  value_adjustment: number;
  kardex_id: string | null;
}

export interface PurchaseEditInfo {
  purchase_edit_id: string;
  inventory_adjustments: PurchaseInventoryAdjustment[];
}

export interface PurchaseItem {
  id: string;
  purchase_id: string;
  product_id: string;
  product_unit_id: string;

  quantity: string;
  unit_quantity: string;
  unit_cost: string;
  total_cost: string;

  created_at: string;
  updated_at: string | null;

  expiry_date: string | null;
  lot_number: string;

  products: Product;
  product_units: ProductUnit;
  lots: Lot[];
}

export interface Purchase {
  id: string;
  company_id: string;
  warehouse_id: string;
  supplier_id: string;
  currency_id: string;
  exchange_rate: string;
  created_by: string;
  status: purchase_status;
  reference_doc: string;
  series?: string | null;
  number?: number | null;
  purchase_series_id?: string | null;
  total: string;
  total_base: string;
  purchase_date: string;
  created_at: string;
  updated_at: string;
  suppliers: Supplier;
  companies: Company;
  warehouses: Warehouse;
  currencies: Currency;
  users: User;
  can_edit?: boolean;
  edit_block_reason?: string | null;
  edit_context?: PurchaseEditContext | null;
  edit_info?: PurchaseEditInfo;
}

export interface PurchaseQueryParams {
  page?: number;
  limit?: number;
  status?: purchase_status;
  supplier_id?: string;
  company_id?: string;
  warehouse_id?: string;
  date_from?: string;
  date_to?: string;
}

export interface PurchaseDetaill {
  id: string;
  company_id: string;
  warehouse_id: string;
  user_id: string;
  customer_id: string;
  price_list_id: string | null;
  currency_id: string;
  exchange_rate: string;
  //purchase_type: purchase_type;
  status: purchase_status;
  subtotal_general: string;
  subtotal_zofra: string;
  igv: string;
  total: string;
  total_base: string;
  purchase_date: string;
  created_at: string;
  updated_at: string;
  observations: string | null;
  discount?: number | string | null;
  discount_amount?: number | string | null;
  //sale_payments?: SalePayment[];

  //customers: Customer;
  companies: Company;
  warehouses: Warehouse;
  users: User;
  currencies: Currency;
  //price_lists: PriceList | null;

  purchase_items: PurchaseItem[];
  //issued_documents: IssuedDocument[];
  /* sale_payments: SalePayment[];
  vouchers: Voucher[];
  receivables: Receivable[]; */
}


export interface PurchaseDetail {
  id: string;
  company_id: string;
  warehouse_id: string;
  supplier_id: string;
  currency_id: string;
  exchange_rate: string;
  created_by: string;
  status: purchase_status;
  reference_doc: string | null;
  series?: string | null;
  number?: number | null;
  purchase_series_id?: string | null;
  total: string;
  total_base: string;
  purchase_date: string;
  created_at: string;
  updated_at: string | null;

  suppliers: Supplier;
  companies: Company;
  warehouses: Warehouse;
  currencies: Currency;
  users: User;
  can_edit?: boolean;
  edit_block_reason?: string | null;
  edit_context?: PurchaseEditContext | null;
  edit_info?: PurchaseEditInfo;

  purchase_items: PurchaseItem[];
}


export interface Lot {
  id: string;
  [key: string]: unknown;
}

