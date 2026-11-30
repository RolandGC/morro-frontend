import { sale_status } from "@/types/types";

export function translateSaleStatus(saleStatus: sale_status) {
    let translate = '';
    switch (saleStatus) {
        case sale_status.delivered:
            translate = "Enviado"
            break;
        case sale_status.cancelled:
            translate = "Anulada"
            break;
        case sale_status.pending:
            translate = "Pendiente"
            break;
        case sale_status.paid:
            translate = "Pagado"
            break;
        case sale_status.cancellation_pending:
            translate = "Anulación pendiente"
            break;
        default:
            break;
    }
    return translate;
}