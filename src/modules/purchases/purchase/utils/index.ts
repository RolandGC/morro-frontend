import { purchase_status } from "@/types/types";
import type { PurchaseDetail } from "../types/purchase.types";
import type { PurchaseForm } from "../validators/purchaseSchema";

export const translatePurchaseStatus = (purchaseStatus: purchase_status): string => {
    let translate = "";
    switch (purchaseStatus) {
        case purchase_status.confirmed:
            translate = "Confirmado"
            break;
        case purchase_status.pending:
            translate = "Pendiente"
            break;
        case purchase_status.cancelled:
            translate = "Cancelado"
            break;
        default:
            break;
    }
    return translate;
}
export function openBase64Pdf(base64: string) {
    const cleanBase64 = base64.includes(",") ? base64.split(",")[1] : base64;
    const byteCharacters = atob(cleanBase64);
    const byteNumbers = new Array(byteCharacters.length);

    for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
    }

    const blob = new Blob([new Uint8Array(byteNumbers)], {
        type: "application/pdf",
    });
    const pdfUrl = URL.createObjectURL(blob);
    window.open(pdfUrl, "_blank");
    setTimeout(() => URL.revokeObjectURL(pdfUrl), 10000);
}


export function purchaseDetailToForm(purchase: PurchaseDetail): PurchaseForm {
    return {
        company_id: purchase.company_id ?? "",
        warehouse_id: purchase.warehouse_id ?? "",
        supplier_id: purchase.supplier_id ?? "",
        currency_id: purchase.currency_id ?? "",
        exchange_rate: Number(purchase.exchange_rate ?? 1),
        reference_doc: purchase.reference_doc ?? "",
        purchase_series_id: purchase.purchase_series_id ?? "",
        purchase_date: purchase.purchase_date
            ? purchase.purchase_date.slice(0, 10)
            : "",
        items: (purchase.purchase_items ?? []).map((item) => ({
            product_id: item.product_id,
            product_unit_id: item.product_unit_id,
            quantity: Number(item.quantity ?? 0),
            unit_cost: Number(item.unit_cost ?? 0),
            lot_number: item.lot_number ?? "",
            expiry_date: item.expiry_date ? item.expiry_date.slice(0, 10) : "",
        })),
    };
}
