import { regime, sale_status, sale_type } from "@/types/types";
import { Customer } from "../../customers/types/customer.type";
import { Company } from "@/modules/core/companies/types/company.type";
import { Warehouse } from "@/modules/core/warehouses/types/warehouse.types";
import { User } from "@/modules/core/user/types/user.types";
import { Currency } from "@/modules/finances/currency/types/currency.types";

export interface SaleEditContext {
  closed_cash_session: boolean;
  closed_cash_session_id: string | null;
  daily_closing_id: string | null;
  daily_closing_recalculation_required: boolean;
}

export interface SaleEditInfo {
  sale_edit_id: string | null;
  closed_cash_session_id: string | null;
  closed_cash_session_edited: boolean;
  daily_closing_id: string | null;
  daily_closing_recalculation_required: boolean;
}

export interface Sale {
  id: string;
  company_id: string;
  warehouse_id: string;
  user_id: string;
  customer_id: string | null;
  is_anonymous?: boolean;
  price_list_id: string | null;
  currency_id: string;
  exchange_rate: string;
  sale_type: sale_type;
  status: sale_status;
  cancellation_reason?: string | null;
  cancellation_error?: string | null;
  cancellation_requested_at?: string | null;
  cancelled_at?: string | null;
  subtotal_general: string;
  subtotal_zofra: string;
  igv: string;
  total: string;
  total_base: string;
  sale_date: string;
  created_at: string;
  updated_at: string;

  customers?: Customer | null;
  companies: Company;
  warehouses: Warehouse;
  notaPedidoBase64: string;
  edit_info?: SaleEditInfo;
  users: User;
  issued_documents: IssuedDocument[];
  sale_items?: SaleItem[];
}

/* export interface IssuedDocument {
  id: string;
  sale_id: string;
  document_type: DocumentType;
  series: string;
  number: number;
  created_at: string;
  customer_id: string | null;
  subtotal: number | null;
  igv: number | null;
  total: number | null;
  pdf_base64: string | null;
  snapshot_json: Record<string, unknown> | null;
} */

export interface IssuedDocument {
  id: string;
  sale_id: string;
  document_type: string;
  series: string;
  number: number;
  created_at: string;
  customer_id: string | null;
  subtotal: string | null;
  igv: string | null;
  total: string | null;
  pdf_base64: string | null;
  snapshot_json?: {
    ruc?: string;
    itemIds?: string[];
    dateLabel?: string;
    customerName?: string;
  } | null;
  issued_document_items?: Array<{
    sale_item_id: string;
  }>;
}

export interface SaleItem {
  id: string;
  product_id: string;
  product_unit_id: string;
  quantity: number | string;
  unit_quantity: number | string;
  unit_price: number | string;
  igv_amount: number | string;
  subtotal: number | string;
  is_bonus: boolean;
  discount?: number | string | null;
  discount_amount?: number | string | null;
  product_name?: string | null;
  products?: {
    id: string;
    name: string;
    model: string;
    brand_id?: string;
    is_active?: boolean | null;
    brands?: { name: string } | null;
  } | null;
  product_units?: {
    id: string;
    name: string;
    conversion_factor: number | string;
    barcode: string | null;
    is_default: boolean;
  } | null;
}

export interface SalePayment {
  id: string;
  payment_account_id?: string | null;
  currency_id?: string | null;
  amount: number | string;
  amount_base: number | string;
  exchange_rate?: number | string;
  payment_method: string | null;
  payment_date: string;
  notes: string | null;
  payment_accounts?: {
    id: string;
    name: string;
    type: string;
    bank_name: string | null;
  } | null;
}
export interface SaleQueryParams {
  page?: number;
  limit?: number;
  status?: sale_status;
  sale_type?: sale_type;
  customer_id?: string;
  company_id?: string;
  warehouse_id?: string;
  date_from?: string;
  date_to?: string;
}

export interface CancellationPreviewBlocker {
  document_id: string;
  document_label: string;
  environment: string;
  required_series_type: string;
  message: string;
}

export interface CancellationPreviewDocument {
  id: string;
  document_type: string;
  series: string;
  number: number;
  action: "credit_note" | "local_cancel" | "already_cancelled";
  voucher_status: string | null;
}

export interface CancellationPreviewPayment {
  source: "sale_payment" | "receivable_payment";
  payment_id: string;
  amount: number;
  amount_base: number;
  payment_account_id: string | null;
  account_type: string | null;
  requires_open_cash_session: boolean;
}

export interface CancellationPreview {
  sale_id: string;
  status: sale_status;
  can_cancel: boolean;
  is_retry: boolean;
  cancellation: {
    requested_at: string | null;
    reason: string | null;
    error: string | null;
    cancelled_at: string | null;
  };
  stock: {
    restore: boolean;
    warehouse_id: string | null;
    items: Array<{
      product_id: string | null;
      product_name: string | null;
      unit: string | null;
      quantity: number;
    }>;
  };
  payments: CancellationPreviewPayment[];
  receivable: {
    id: string;
    status: string;
    pending_amount: number;
    pending_base: number;
    paid_amount: number;
    paid_base: number;
  } | null;
  documents: CancellationPreviewDocument[];
  blockers: CancellationPreviewBlocker[];
  requires_credit_note: boolean;
}

export interface CancelSalePayload {
  reason: string;
  cash_session_id?: string;
}

export interface CancelSaleResult {
  sale_id: string;
  status: sale_status;
  completed?: boolean;
  already_cancelled?: boolean;
  credit_notes?: Array<{
    document_id: string;
    action: string;
    status?: string;
    series?: string;
    number?: number;
    message?: string | null;
  }>;
  refunds?: number;
  stock_movements?: number;
  pending_base?: number;
  errors?: string[];
  message?: string;
}

export interface SaleDetail {
  id: string;
  company_id: string;
  warehouse_id: string;
  user_id: string;
  customer_id: string | null;
  is_anonymous?: boolean;
  price_list_id: string | null;
  currency_id: string;
  exchange_rate: string;
  sale_type: sale_type;
  status: sale_status;
  subtotal_general: string;
  subtotal_zofra: string;
  igv: string;
  total: string;
  total_base: string;
  sale_date: string;
  created_at: string;
  updated_at: string;
  observations: string | null;
  can_edit?: boolean;
  edit_block_reason?: string | null;
  edit_context?: SaleEditContext | null;
  edit_info?: SaleEditInfo;
  discount?: number | string | null;
  discount_amount?: number | string | null;
  sale_payments?: SalePayment[];

  customers?: Customer | null;
  companies: Company;
  warehouses: Warehouse;
  users: User;
  currencies: Currency;
  //price_lists: PriceList | null;

  sale_items: SaleItem[];
  issued_documents: IssuedDocument[];
  /* sale_payments: SalePayment[];
  vouchers: Voucher[];
  receivables: Receivable[]; */
}



export interface LocalSaleItem {
  id: string;
  label: string;
  regime?: regime;
  issuedDocument?: {
    id: string;
    document_type: string;
    series: string;
    number: number;
  } | null;
}