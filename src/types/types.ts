export interface PaginationMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    environment?: "beta" | "produccion" | null;
}

export interface PaginationResponse<T> {
    data: T[];
    meta: PaginationMeta;
}

export interface Permission {
    id: string;
    name: string;
    module: string;
    action: string;
    description: string | null;
    is_active: boolean;
    created_at: string | null;
    updated_at: string | null;
    display_name: string | null;
}

export type PermissionAction =
    | "read"
    | "create"
    | "update"
    | "delete"
    | "open"
    | "close";


export enum cash_session_status {
    open = "open",
    closed = "closed",
}

export enum credit_note_status {
    pending = "pending",
    accepted = "accepted",
    rejected = "rejected",
}

export enum daily_closing_status {
    open = "open",
    closed = "closed",
}

export enum doc_type {
    dni = "dni",
    ruc = "ruc",
    ce = "ce",
}

export enum movement_type {
    purchase = "purchase",
    sale = "sale",
    transfer = "transfer",
    adjustment = "adjustment",
}

export enum payment_account_type {
    cash = "cash",
    yape = "yape",
    plin = "plin",
    debit_card = "debit_card",
    credit_card = "credit_card",
    transfer = "transfer",
}

export enum purchase_status {
    pending = "pending",
    confirmed = "confirmed",
    cancelled = "cancelled",
}

export enum receivable_status {
    pending = "pending",
    partial = "partial",
    paid = "paid",
    overdue = "overdue",
}

export enum reference_type {
    purchase = "purchase",
    sale = "sale",
    stock_movement = "stock_movement",
}

export enum regime {
    general = "general",
    zofra = "zofra",
    mixed = "mixed",
}

export enum sale_status {
    pending = "pending",
    paid = "paid",
    delivered = "delivered",
    cancelled = "cancelled",
    cancellation_pending = "cancellation_pending",
}

export enum sale_type {
    cash = "cash",
    credit = "credit",
}

export enum stock_movement_status {
    pending = "pending",
    confirmed = "confirmed",
    cancelled = "cancelled",
}

export enum sunat_status {
    pending = "pending",
    accepted = "accepted",
    rejected = "rejected",
    contingency = "contingency",
}

export enum transfer_type {
    internal = "internal",
    intercompany = "intercompany",
}

export enum voucher_type {
    receipt = "receipt",
    invoice = "invoice",
}

export enum warehouse_type {
    warehouse = "warehouse",
    store = "store",
}

export enum series_type {
    general = "general",
    zofra = "zofra",
    order_note = "order_note",
    boleta_general = "boleta_general",
    boleta_zofra = "boleta_zofra",
    factura_general = "factura_general",
    factura_zofra = "factura_zofra",
    nota_credito_boleta_general = "nota_credito_boleta_general",
    nota_credito_boleta_zofra = "nota_credito_boleta_zofra",
    nota_credito_factura_general = "nota_credito_factura_general",
    nota_credito_factura_zofra = "nota_credito_factura_zofra",
}
