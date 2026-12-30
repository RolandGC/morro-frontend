"use client";

import { useEffect, useState } from "react";
import { AlertCircle, BookOpenText } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { SectionCard } from "@/components/section-card";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { formatDateTime } from "@/hooks/dateFormat";
import { formatCurrency, formatNumber } from "@/lib/format";

import { REFERENCE_TYPE_LABELS } from "../constants/kardex.constants";
import { kardexService } from "../services/kardex.service";
import { useKardexStore } from "../store/kardex.store";
import type { KardexEntry } from "../types/kardex.types";
import { KardexMovementBadge } from "./KardexMovementBadge";

const quantityOptions: Intl.NumberFormatOptions = {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
};

function SummaryItem({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-lg border bg-card px-3 py-2">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
                {value}
            </p>
        </div>
    );
}

interface DetailState {
    id: string;
    entry: KardexEntry | null;
    error: boolean;
}

export default function KardexDetailModal() {
    const { detailId, close } = useKardexStore();
    const [detailState, setDetailState] = useState<DetailState | null>(null);

    useEffect(() => {
        if (!detailId) return;

        let active = true;

        const loadDetail = async () => {
            try {
                const response = await kardexService.getById(detailId);

                if (response.status !== 200) {
                    throw new Error("Respuesta inesperada al obtener el detalle");
                }

                if (active) {
                    setDetailState({
                        id: detailId,
                        entry: response.data,
                        error: false,
                    });
                }
            } catch (loadError) {
                console.error("Error cargando detalle de kardex:", loadError);
                if (active) {
                    setDetailState({
                        id: detailId,
                        entry: null,
                        error: true,
                    });
                }
            }
        };

        void loadDetail();

        return () => {
            active = false;
        };
    }, [detailId]);

    const isCurrentDetail = detailState?.id === detailId;
    const loading = Boolean(detailId) && !isCurrentDetail;
    const error =
        Boolean(detailId) && isCurrentDetail && (detailState?.error ?? false);
    const entry =
        Boolean(detailId) && isCurrentDetail
            ? (detailState?.entry ?? null)
            : null;

    const productLabel = entry
        ? [entry.products?.name ?? "Producto", entry.products?.model]
              .filter(Boolean)
              .join(" · ")
        : "—";

    const orderNoteLabel = entry?.sale
        ? entry.sale.order_note_series &&
          entry.sale.order_note_number !== null
            ? `${entry.sale.order_note_series}-${String(
                  entry.sale.order_note_number
              ).padStart(4, "0")}`
            : "—"
        : "—";

    return (
        <Dialog
            open={detailId !== null}
            onOpenChange={(value) => {
                if (!value) close();
            }}
        >
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl lg:max-w-5xl">
                <DialogHeader>
                    <DialogTitle className="font-bold text-2xl">
                        Detalle del movimiento
                    </DialogTitle>
                    {entry && <KardexMovementBadge type={entry.movement_type} />}
                </DialogHeader>

                {loading ? (
                    <Spinner />
                ) : error ? (
                    <EmptyState
                        icon={AlertCircle}
                        title="No se pudo cargar el detalle"
                        description="El movimiento puede no existir o no estar disponible."
                        action={
                            <Button variant="outline" onClick={close}>
                                Cerrar
                            </Button>
                        }
                    />
                ) : entry ? (
                    <div className="flex flex-col gap-4">
                        <SectionCard
                            icon={BookOpenText}
                            title="Información del movimiento"
                            description="Datos persistidos por el backend al registrar el movimiento."
                        >
                            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                                <SummaryItem
                                    label="Producto"
                                    value={productLabel}
                                />
                                <SummaryItem
                                    label="Almacén"
                                    value={entry.warehouses?.name ?? "—"}
                                />
                                <SummaryItem
                                    label="Fecha"
                                    value={formatDateTime(entry.created_at)}
                                />
                                <SummaryItem
                                    label="Usuario"
                                    value={
                                        entry.users?.name ??
                                        entry.users?.email ??
                                        "—"
                                    }
                                />
                            </div>
                        </SectionCard>

                        <SectionCard
                            title="Cantidades y costos"
                            description="Las cantidades están expresadas en unidad base."
                        >
                            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                                <SummaryItem
                                    label="Entrada"
                                    value={formatNumber(
                                        entry.quantity_in,
                                        quantityOptions
                                    )}
                                />
                                <SummaryItem
                                    label="Salida"
                                    value={formatNumber(
                                        entry.quantity_out,
                                        quantityOptions
                                    )}
                                />
                                <SummaryItem
                                    label="Saldo anterior"
                                    value={formatNumber(
                                        entry.stock_before,
                                        quantityOptions
                                    )}
                                />
                                <SummaryItem
                                    label="Saldo posterior"
                                    value={formatNumber(
                                        entry.stock_after,
                                        quantityOptions
                                    )}
                                />
                                <SummaryItem
                                    label="Costo unitario"
                                    value={formatCurrency(entry.unit_cost)}
                                />
                                <SummaryItem
                                    label="Promedio anterior"
                                    value={formatCurrency(entry.avg_cost_before)}
                                />
                                <SummaryItem
                                    label="Promedio posterior"
                                    value={formatCurrency(entry.avg_cost_after)}
                                />
                            </div>
                        </SectionCard>

                        <SectionCard
                            title="Documento de origen"
                            description="Referencia registrada por el movimiento que originó el kardex."
                        >
                            {entry.sale && (
                                <div className="mb-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                                    <SummaryItem
                                        label="Fecha de venta"
                                        value={
                                            entry.sale.sale_date
                                                ? formatDateTime(
                                                      entry.sale.sale_date
                                                  )
                                                : "—"
                                        }
                                    />
                                    <SummaryItem
                                        label="Nota de pedido"
                                        value={orderNoteLabel}
                                    />
                                </div>
                            )}
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                <SummaryItem
                                    label="Tipo de referencia"
                                    value={
                                        entry.reference_type
                                            ? (REFERENCE_TYPE_LABELS[
                                                  entry.reference_type
                                              ] ?? entry.reference_type)
                                            : "—"
                                    }
                                />
                                <div className="rounded-lg border bg-card px-3 py-2">
                                    <p className="text-xs text-muted-foreground">
                                        ID de referencia
                                    </p>
                                    <p className="mt-0.5 break-all font-mono text-xs text-foreground">
                                        {entry.reference_id ?? "—"}
                                    </p>
                                </div>
                            </div>
                            <p className="mt-3 text-xs text-muted-foreground">
                                El backend no distingue devoluciones dentro de
                                “Compra / devolución” ni ajustes dentro de
                                “Movimiento / ajuste”.
                            </p>
                        </SectionCard>
                    </div>
                ) : null}
            </DialogContent>
        </Dialog>
    );
}
