"use client";

import { useEffect, useState } from "react";
import {
    AlertTriangle,
    Ban,
    CheckCircle2,
    FileText,
    Loader2,
    RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { showToast } from "@/hooks/useToast";

import { electronicInvoicingService } from "../services/electronicInvoicing.service";
import type { ElectronicCancellationPreview } from "../types/electronicInvoicing.types";
import { getElectronicInvoicingErrorMessage } from "../utils/electronicInvoicingError";
import { formatDocumentNumber } from "../utils/electronicInvoicingFormat";

interface ElectronicInvoicingCancellationModalProps {
    documentId: string | null;
    onOpenChange: (open: boolean) => void;
    onCancelled: () => Promise<void> | void;
}

const ACTION_LABELS: Record<string, string> = {
    zero_cancel:
        "Se emitirá el comprobante con importe cero a SUNAT y luego se marcará como anulado.",
    credit_note:
        "Se emitirá una nota de crédito para anular el comprobante ante SUNAT.",
    already_cancelled: "El comprobante ya está anulado.",
    blocked: "No se puede anular el comprobante en este momento.",
};

export default function ElectronicInvoicingCancellationModal({
    documentId,
    onOpenChange,
    onCancelled,
}: ElectronicInvoicingCancellationModalProps) {
    const [preview, setPreview] = useState<ElectronicCancellationPreview | null>(
        null
    );
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [reason, setReason] = useState("");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!documentId) return;

        let active = true;
        const timer = setTimeout(() => {
            setLoading(true);
            setPreview(null);
            setReason("");
            setError(null);

            void electronicInvoicingService
                .getCancellationPreview(documentId)
                .then((response) => {
                    if (!active) return;
                    setPreview(response.data);
                })
                .catch((requestError: unknown) => {
                    if (!active) return;
                    setError(
                        getElectronicInvoicingErrorMessage(
                            requestError,
                            "No se pudo revisar el comprobante"
                        )
                    );
                })
                .finally(() => {
                    if (active) setLoading(false);
                });
        }, 0);

        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [documentId]);

    const handleSubmit = async () => {
        if (!documentId || !preview?.can_cancel || !reason.trim()) return;

        setSubmitting(true);
        setError(null);

        try {
            const response = await electronicInvoicingService.cancelDocument(
                documentId,
                reason.trim()
            );
            const result = response.data;

            if (!result.completed) {
                setError(
                    result.message ||
                        "No se pudo completar la anulación del comprobante."
                );
                showToast(
                    result.message ||
                        "No se pudo completar la anulación del comprobante.",
                    "warning",
                    5000
                );
                return;
            }

            showToast(
                result.message || "Comprobante anulado correctamente",
                "success",
                3500
            );
            await onCancelled();
            onOpenChange(false);
        } catch (requestError: unknown) {
            const message = getElectronicInvoicingErrorMessage(
                requestError,
                "No se pudo anular el comprobante"
            );
            setError(message);
            showToast(message, "error", 5000);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={documentId !== null} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        <Ban className="size-5 text-destructive" />
                        Anular comprobante
                    </DialogTitle>
                    <DialogDescription>
                        Esta acción anula solo el comprobante fiscal. No modifica la
                        venta, el stock, los pagos ni la cuenta por cobrar.
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="flex min-h-40 items-center justify-center">
                        <Loader2 className="size-6 animate-spin text-muted-foreground" />
                    </div>
                ) : error && !preview ? (
                    <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800">
                        {error}
                    </div>
                ) : preview ? (
                    <div className="flex flex-col gap-4">
                        <div className="rounded-lg border bg-muted/30 p-4">
                            <div className="flex items-center gap-2">
                                <FileText className="size-4 text-primary" />
                                <p className="font-semibold">
                                    {formatDocumentNumber(
                                        preview.document.series,
                                        preview.document.number
                                    )}
                                </p>
                            </div>
                            <p className="mt-2 text-sm text-muted-foreground">
                                {ACTION_LABELS[preview.action]}
                            </p>
                        </div>

                        {preview.action === "already_cancelled" ? (
                            <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                                <CheckCircle2 className="size-4" />
                                El comprobante ya está anulado.
                            </div>
                        ) : preview.blockers.length > 0 ? (
                            <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                                <div className="flex items-center gap-2 font-semibold">
                                    <AlertTriangle className="size-4" />
                                    Anulación bloqueada
                                </div>
                                <ul className="mt-2 list-disc space-y-1 pl-5">
                                    {preview.blockers.map((blocker) => (
                                        <li key={`${blocker.code}-${blocker.message}`}>
                                            {blocker.message}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ) : (
                            <div className="rounded-lg border bg-background p-4 text-sm">
                                <p className="font-medium">Venta y operación</p>
                                <p className="mt-1 text-muted-foreground">
                                    La venta seguirá activa y los productos seguirán
                                    vendidos. Si se debe devolver mercadería o dinero,
                                    usa la anulación global de la venta.
                                </p>
                            </div>
                        )}

                        {preview.can_cancel && (
                            <div className="flex flex-col gap-2">
                                <label
                                    htmlFor="electronic-cancel-reason"
                                    className="text-sm font-medium"
                                >
                                    Motivo
                                </label>
                                <textarea
                                    id="electronic-cancel-reason"
                                    value={reason}
                                    onChange={(event) => setReason(event.target.value)}
                                    placeholder="Ej. El cliente solicitó anular el comprobante"
                                    className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    disabled={submitting}
                                />
                            </div>
                        )}

                        {error && (
                            <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 whitespace-pre-line">
                                {error}
                            </div>
                        )}
                    </div>
                ) : null}

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={submitting}
                    >
                        Cerrar
                    </Button>
                    {preview?.can_cancel && (
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => void handleSubmit()}
                            disabled={submitting || !reason.trim()}
                        >
                            {submitting ? (
                                <Loader2 className="mr-2 size-4 animate-spin" />
                            ) : (
                                <RefreshCw className="mr-2 size-4" />
                            )}
                            {submitting ? "Anulando..." : "Anular comprobante"}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
