"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CalendarClock, Printer, ReceiptText, UserRound } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/Spinner";
import { useToast } from "@/hooks/useToast";
import { purchaseService } from "../services/purchase.service";
import { PurchaseDetail, PurchaseItem } from "../types/purchase.types";
import { openBase64Pdf, translatePurchaseStatus } from "../utils";

function formatAmount(value: number | string | null | undefined, currency?: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";

  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: currency || "PEN",
  }).format(amount);
}

function formatQuantity(value: number | string) {
  const quantity = Number(value);
  if (!Number.isFinite(quantity)) return "—";

  return new Intl.NumberFormat("es-PE", {
    maximumFractionDigits: 4,
  }).format(quantity);
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function DetailField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 wrap-break-word text-sm font-medium">{value || "—"}</dd>
    </div>
  );
}

function purchaseItemName(item: PurchaseItem) {
  return [
    item.products?.name ?? item.products?.name,
    item.products?.brands?.name,
    item.products?.model,
  ]
    .filter(Boolean)
    .join(" · ") || "Producto";
}

export default function PurchaseDetailModal({
  purchaseId,
  onOpenChange,
}: {
  purchaseId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { notify } = useToast();
  const [purchase, setPurchase] = useState<PurchaseDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadPurchase = async (id: string) => {
    setLoading(true);
    setLoadError(false);

    try {
      const response = await purchaseService.getById(id);
      if (response.status !== 200) throw new Error("No se pudo cargar la compra");
      setPurchase(response?.data as PurchaseDetail);
    } catch (error) {
      console.error("Error cargando el detalle de compra:", error);
      setPurchase(null);
      setLoadError(true);
      notify("No se pudo cargar el detalle de la compra", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (purchaseId) void loadPurchase(purchaseId);
    else {
      setPurchase(null);
      setLoadError(false);
    }
  }, [purchaseId]);

  const handlePrint = async () => {
    if (!purchaseId) return;

    setPrinting(true);
    try {
      const response = await purchaseService.getReceipt(purchaseId);
      const base64 = response.data?.base64;

      if (!base64) {
        throw new Error("No se recibió el comprobante.");
      }

      openBase64Pdf(base64);
      notify("Comprobante generado correctamente", "success", 3000);
    } catch (error) {
      console.error("Error al generar el comprobante de compra:", error);
      notify("No se pudo generar el comprobante de compra", "error", 3000);
    } finally {
      setPrinting(false);
    }
  };

  const currency = purchase?.currencies?.code ?? "PEN";
  const lineItems = purchase?.purchase_items ?? [];
  const subtotal = Number(purchase?.total_base ?? 0);
  /* const paymentSummary = purchase?.purchase_payments
    ?.map((payment) =>
      [
        formatPaymentMethod(payment.payment_method),
        payment.payment_accounts?.name,
      ]
        .filter(Boolean)
        .join(" · ")
    )
    .filter(Boolean)
    .join(", "); */

  return (
    <Dialog open={purchaseId !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl lg:max-w-5xl">
        <DialogHeader className="flex flex-row items-center justify-between gap-3 pr-8">
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <ReceiptText className="size-5 text-primary" />
            Detalle de compra
          </DialogTitle>
          <Button
            type="button"
            size="sm"
            onClick={handlePrint}
            disabled={!purchaseId || printing}
          >
            <Printer className="size-3.5" />
            {printing ? "Generando..." : "Imprimir comprobante"}
          </Button>
        </DialogHeader>

        {loading ? (
          <div className="flex min-h-56 items-center justify-center"><Spinner /></div>
        ) : loadError ? (
          <EmptyState
            icon={AlertCircle}
            title="No se pudo cargar la compra"
            description="Ocurrió un error al consultar el detalle registrado."
            action={
              <Button variant="outline" onClick={() => purchaseId && void loadPurchase(purchaseId)}>
                Reintentar
              </Button>
            }
          />
        ) : purchase ? (
          <div className="flex flex-col gap-5">
            <section className="grid grid-cols-2 gap-4 rounded-lg border p-4 sm:grid-cols-3">
              <DetailField
                label="Serie / Número"
                value={
                    purchase.series
                        ? `${purchase.series} N° ${String(
                              purchase.number ?? 0
                          ).padStart(5, "0")}`
                        : "—"
                }
              />
                  <DetailField label="Fecha y hora" value={formatDateTime(purchase.created_at)} />
                  <DetailField label="Estado" value={translatePurchaseStatus(purchase.status)} />
            </section>

            <section className="rounded-lg border p-4">
              <h3 className="mb-3 flex items-center gap-2 font-semibold">
                <UserRound className="size-4 text-muted-foreground" /> Proveedor y responsable
              </h3>
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <DetailField label="Proveedor" value={purchase.suppliers?.name} />
                <DetailField label="Documento" value={[purchase.suppliers?.ruc].filter(Boolean).join(" ")} />
                {/* <DetailField label="Teléfono" value={purchase.suppliers?.phone} /> */}
                {/* <DetailField label="Correo" value={purchase.suppliers?.email} /> */}
                <DetailField label="Comprador" value={purchase.users?.name ?? purchase.users?.email} />
              </dl>
            </section>

            <section className="rounded-lg border p-4">
              <h3 className="mb-3 font-semibold">Productos</h3>
              {lineItems.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-140 text-sm">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="px-2 py-2 font-medium">N°</th>
                        <th className="px-2 py-2 font-medium">Producto</th>
                        <th className="px-2 py-2 font-medium">Unidad</th>
                        <th className="px-2 py-2 text-right font-medium">Cantidad</th>
                        <th className="px-2 py-2 text-right font-medium">Precio unitario</th>
                        <th className="px-2 py-2 text-right font-medium">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lineItems.map((item, index) => (
                        <tr key={item.id ?? `${item.product_id}-${index}`} className="border-b last:border-0">
                          <td className="px-2 py-3 font-medium">{index + 1}</td>
                          <td className="px-2 py-3 font-medium">
                            <div className="flex flex-col gap-1">
                              <span>{purchaseItemName(item)}</span>
                              {item.products?.is_active === false && (
                                <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-[11px] font-normal text-muted-foreground">
                                  Producto desactivado
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-2 py-3">{item.product_units?.name ?? "—"}</td>
                          <td className="px-2 py-3 text-right tabular-nums">{formatQuantity(item.quantity)}</td>
                          <td className="px-2 py-3 text-right tabular-nums">{formatAmount(item.unit_cost, currency)}</td>
                          <td className="px-2 py-3 text-right tabular-nums">{formatAmount(item.total_cost, currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">La compra no contiene productos detallados.</p>
              )}
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border p-4">
                <h3 className="mb-3 flex items-center gap-2 font-semibold">
                  <CalendarClock className="size-4 text-muted-foreground" /> Pago y observaciones
                </h3>
                <dl className="grid grid-cols-2 gap-3">
                  {/* <DetailField label="Método y cuenta de pago" value={paymentSummary} /> */}
                  <DetailField label="Almacén" value={purchase.warehouses?.name} />
                  {/* <DetailField label="Observaciones" value={purchase.} /> */}
                </dl>
              </div>

              <div className="rounded-lg border bg-muted/20 p-4">
                <h3 className="mb-3 font-semibold">Resumen de pago</h3>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Subtotal</dt><dd>{formatAmount(subtotal, currency)}</dd></div>
                  {/* <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Impuestos (IGV)</dt><dd>{formatAmount(purchase., currency)}</dd></div> */}
                  <div className="flex justify-between gap-3 border-t pt-3 text-base font-bold"><dt>Total</dt><dd>{formatAmount(purchase.total, currency)}</dd></div>
                </dl>
              </div>
            </section>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}