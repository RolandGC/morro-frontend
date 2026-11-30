import { series_type } from "@/types/types";

export const translateSerieType = (serieType: series_type): string => {
    let translate = "";
    switch (serieType) {
        case series_type.general:
            translate = "Rég. General (legado)"
            break;
        case series_type.zofra:
            translate = "Zofra (legado)"
            break;
        case series_type.order_note:
            translate = "Nota pedido"
            break;
        case series_type.boleta_general:
            translate = "Boleta general"
            break;
        case series_type.boleta_zofra:
            translate = "Boleta ZOFRA"
            break;
        case series_type.factura_general:
            translate = "Factura general"
            break;
        case series_type.factura_zofra:
            translate = "Factura ZOFRA"
            break;
        case series_type.nota_credito_boleta_general:
            translate = "Nota de crédito boleta general"
            break;
        case series_type.nota_credito_boleta_zofra:
            translate = "Nota de crédito boleta ZOFRA"
            break;
        case series_type.nota_credito_factura_general:
            translate = "Nota de crédito factura general"
            break;
        case series_type.nota_credito_factura_zofra:
            translate = "Nota de crédito factura ZOFRA"
            break;
        default:
            break;
    }
    return translate;
}