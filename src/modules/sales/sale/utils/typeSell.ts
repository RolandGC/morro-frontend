import { sale_type } from "@/types/types";

export function translateSaleType(saleStatus: sale_type) {
    let translate = '';
    switch (saleStatus) {
        case sale_type.cash:
            translate = "Al contado"
            break;
        case sale_type.credit:
            translate = "Crédito"
            break;
        default:
            break;
    }
    return translate;
}