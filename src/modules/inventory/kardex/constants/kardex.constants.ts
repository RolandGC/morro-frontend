import type { movement_type, reference_type } from "@/types/types";

export const KARDEX_PERMISSIONS = {
    read: "kardex.read",
} as const;

export const MOVEMENT_TYPE_LABELS: Record<movement_type, string> = {
    purchase: "Compra",
    sale: "Venta",
    transfer: "Transferencia",
    adjustment: "Ajuste",
};

export const MOVEMENT_TYPE_STYLES: Record<movement_type, string> = {
    purchase: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    sale: "bg-sky-50 text-sky-700 ring-sky-600/20",
    transfer: "bg-violet-50 text-violet-700 ring-violet-600/20",
    adjustment: "bg-amber-50 text-amber-700 ring-amber-600/20",
};

/**
 * El backend usa `stock_movement` tanto para transferencias como para ajustes,
 * y `purchase` también para devoluciones de compra.
 */
export const REFERENCE_TYPE_LABELS: Record<reference_type, string> = {
    purchase: "Compra / devolución",
    sale: "Venta",
    stock_movement: "Movimiento / ajuste",
};
