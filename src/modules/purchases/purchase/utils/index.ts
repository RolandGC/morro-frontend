import { purchase_status } from "@/types/types";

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
