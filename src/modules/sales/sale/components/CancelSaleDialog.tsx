"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  Package,
  RefreshCw,
  Wallet,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/useToast";
import { formatCurrency } from "@/lib/format";
import { saleService } from "../services/sale.service";
import { CancellationPreview, Sale } from "../types/sale.types";

interface CancelSaleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sale: Sale;
  onSuccess?: () => void | Promise<void>;
}

const documentActionLabel: Record<string, string> = {
  credit_note: "Se emitirá una nota de crédito a SUNAT",
  local_cancel: "Se anulará el comprobante local",
  already_cancelled: "El comprobante ya está anulado",
};

export default function CancelSaleDialog({
  open,
  onOpenChange,
  sale,
  onSuccess,
}: CancelSaleDialogProps) {
  const { notify } = useToast();
  const router = useRouter();
  const [preview, setPreview] = useState<CancellationPreview | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loading = open && !preview && !error;
  const isRetry = preview?.is_retry ?? sale.status === "cancellation_pending";

  const cashRefundRequired = useMemo(
    () =>
      preview?.payments.some((payment) => payment.requires_open_cash_session),
    [preview],
  );

  useEffect(() => {
    if (!open) return;

    let active = true;

    void saleService
      .getCancellationPreview(sale.id)
      .then((response) => {
        if (!active) return;
        setPreview(response.data);
        if (response.data.cancellation.reason) {
          setReason(response.data.cancellation.reason);
        }
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(getErrorMessage(requestError));
      });

    return () => {
      active = false;
    };
  }, [open, sale.id, reloadKey]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setPreview(null);
      setError(null);
      setReason("");
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async () => {
    if (!reason.trim()) {
      setError("Indica el motivo de la anulación.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await saleService.cancel(sale.id, {
        reason: reason.trim(),
      });
      const result = response.data;

      await onSuccess?.();

      if (result.completed === false) {
        setError(
          result.errors?.join("\n") ||
            result.message ||
            "La anulación quedó pendiente.",
        );
        notify(
          "La anulación quedó pendiente. Revisa el detalle.",
          "warning",
          5000,
        );
        setReloadKey((value) => value + 1);
        return;
      }

      notify("Venta anulada correctamente", "success", 3500);
      handleOpenChange(false);
    } catch (requestError: unknown) {
      setError(getErrorMessage(requestError));
      notify("No se pudo anular la venta", "error", 3500);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            {isRetry ? (
              <RefreshCw className="h-5 w-5 text-amber-600" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-red-600" />
            )}
            {isRetry ? "Reintentar anulación" : "Anular venta"}
          </DialogTitle>
          <DialogDescription>
            La venta no se elimina. Se reversarán los procesos generados y
            quedará registrada como anulada.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Revisando la venta...
          </div>
        ) : (
          <div className="space-y-4">
            {preview && (
              <>
                <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                  <p className="font-medium">
                    Venta {sale.issued_documents?.[0]?.series ?? ""}
                    {sale.issued_documents?.[0]?.number
                      ? `-${sale.issued_documents[0].number}`
                      : ""}{" "}
                    por {formatCurrency(sale.total)}
                  </p>
                  <p className="text-muted-foreground">
                    Estado actual:{" "}
                    {sale.status === "pending"
                      ? "Pendiente"
                      : sale.status === "paid"
                        ? "Pagado"
                        : sale.status === "delivered"
                          ? "Entregado"
                          : sale.status === "cancellation_pending"
                            ? "Anulación pendiente"
                            : "Anulado"}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <SummaryCard
                    icon={<Package className="h-4 w-4" />}
                    title="Inventario"
                    description={
                      preview.stock.restore
                        ? "Se devolverá el stock al almacén."
                        : "No se tocará el stock."
                    }
                  />
                  <SummaryCard
                    icon={<Wallet className="h-4 w-4" />}
                    title="Pagos"
                    description={
                      preview.payments.length === 0
                        ? "No hay pagos por devolver."
                        : `Se devolverán ${preview.payments.length} pago(s) por ${formatCurrency(
                            preview.payments.reduce(
                              (sum, payment) => sum + payment.amount_base,
                              0,
                            ),
                          )}.`
                    }
                  />
                  <SummaryCard
                    icon={<FileText className="h-4 w-4" />}
                    title="Cuenta por cobrar"
                    description={
                      preview.receivable
                        ? "La cuenta por cobrar quedará cancelada."
                        : "No hay cuenta por cobrar."
                    }
                  />
                  <SummaryCard
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    title="Comprobantes"
                    description={
                      preview.documents.length === 0
                        ? "No hay boleta ni factura emitida."
                        : preview.documents
                            .map(
                              (document) =>
                                `${document.series}-${document.number}: ${
                                  documentActionLabel[document.action] ??
                                  document.action
                                }`,
                            )
                            .join(" · ")
                    }
                  />
                </div>

                {preview.requires_credit_note && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                    El comprobante ya fue aceptado por SUNAT. Se emitirá una
                    nota de crédito. Si SUNAT no la acepta, la venta quedará en
                    “anulación pendiente” y podrás reintentarlo.
                  </div>
                )}

                {preview.blockers.length > 0 && (
                  <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
                    <p className="mb-2 font-semibold">
                      Falta configurar una serie de nota de crédito
                    </p>
                    <ul className="mb-3 list-disc space-y-1 pl-4">
                      {preview.blockers.map((blocker) => (
                        <li key={blocker.document_id}>{blocker.message}</li>
                      ))}
                    </ul>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => router.push("/core/series")}
                    >
                      Ir a Series
                    </Button>
                  </div>
                )}

                {cashRefundRequired && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                    Hay pagos por devolver. Para completar la devolución debe
                    existir una caja abierta del usuario actual.
                  </div>
                )}

                {preview.cancellation.error && (
                  <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 whitespace-pre-line">
                    {preview.cancellation.error}
                  </div>
                )}
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="cancel-reason">Motivo de la anulación</Label>
              <textarea
                id="cancel-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Ej. Cliente devolvió la mercadería"
                className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                disabled={submitting}
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 whitespace-pre-line">
                {error}
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={submitting}
          >
            Volver
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleSubmit}
            disabled={
              loading ||
              submitting ||
              !preview ||
              preview.blockers.length > 0 ||
              !reason.trim()
            }
          >
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isRetry ? "Reintentar anulación" : "Anular venta"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SummaryCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border p-3">
      <div className="mb-1 flex items-center gap-2 text-sm font-medium">
        {icon}
        {title}
      </div>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

function getErrorMessage(error: unknown): string {
  const requestError = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const message = requestError.response?.data?.message;
  if (Array.isArray(message)) return message.join(", ");
  return message || requestError.message || "Ocurrió un error inesperado.";
}
