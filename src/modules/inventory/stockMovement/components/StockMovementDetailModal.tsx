"use client";

import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeftRight } from "lucide-react";

import { SectionCard } from "@/components/section-card";
import { EmptyState } from "@/components/empty-state";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { formatDateTime } from "@/hooks/dateFormat";
import { formatNumber } from "@/lib/format";
import type { Company } from "@/modules/core/companies/types/company.type";
import type { User } from "@/modules/core/user/types/user.types";

import { stockMovementService } from "../services/stockMovement.service";
import { useStockMovementStore } from "../store/stockMovement.store";
import type { StockMovement } from "../types/stockMovement.type";
import {
    StatusBadge,
    TransferTypeBadge,
    getUserName,
} from "../utils/stockMovement.utils";
import { getCompanyName } from "../utils/stockMovementContext";

const quantityOptions: Intl.NumberFormatOptions = {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
};

function SummaryItem({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="rounded-lg border bg-card px-3 py-2">
            <p className="text-xs text-muted-foreground">{label}</p>
            <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
                {value}
            </div>
        </div>
    );
}

interface DetailState {
    id: string;
    movement: StockMovement | null;
    error: boolean;
}

export default function StockMovementDetailModal({
    users,
    companies,
}: {
    users: User[];
    companies: Company[];
}) {
    const { detailId, close } = useStockMovementStore();
    const [detailState, setDetailState] = useState<DetailState | null>(null);

    useEffect(() => {
        if (!detailId) return;

        let active = true;

        const loadDetail = async () => {
            try {
                const response = await stockMovementService.getById(detailId);

                if (response.status !== 200) {
                    throw new Error("Respuesta inesperada al obtener el detalle");
                }

                if (active) {
                    setDetailState({
                        id: detailId,
                        movement: response.data,
                        error: false,
                    });
                }
            } catch (loadError) {
                console.error("Error cargando detalle de transferencia:", loadError);
                if (active) {
                    setDetailState({
                        id: detailId,
                        movement: null,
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
    const movement =
        Boolean(detailId) && isCurrentDetail
            ? (detailState?.movement ?? null)
            : null;
    const items = movement?.stock_movement_items ?? [];
    const origin =
        movement?.warehouses_stock_movements_source_warehouse_idTowarehouses
            ?.name ?? "—";
    const target =
        movement?.warehouses_stock_movements_target_warehouse_idTowarehouses
            ?.name ?? "—";
    const sourceCompany = getCompanyName(movement?.source_company_id, companies);
    const targetCompany = getCompanyName(movement?.target_company_id, companies);

    return (
        <Dialog
            open={detailId !== null}
            onOpenChange={(value) => {
                if (!value) close();
            }}
        >
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl lg:max-w-6xl">
                <DialogHeader>
                    <DialogTitle className="font-bold text-2xl">
                        Detalle de transferencia de stock
                    </DialogTitle>
                </DialogHeader>

                {loading ? (
                    <Spinner />
                ) : error ? (
                    <EmptyState
                        icon={AlertCircle}
                        title="No se pudo cargar el detalle"
                        description="La transferencia puede no existir o no estar disponible."
                        action={
                            <Button variant="outline" onClick={close}>
                                Cerrar
                            </Button>
                        }
                    />
                ) : movement ? (
                    <div className="flex flex-col gap-4">
                        <SectionCard
                            icon={ArrowLeftRight}
                            title="Información del traspaso"
                            description="Traslado desde el almacén de origen seleccionado hacia el almacén activo de la sesión; no genera documentos de venta ni pago."
                        >
                            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                                <SummaryItem label="Empresa origen" value={sourceCompany} />
                                <SummaryItem label="Almacén origen" value={origin} />
                                <SummaryItem label="Empresa destino" value={targetCompany} />
                                <SummaryItem label="Almacén destino" value={target} />
                                <SummaryItem
                                    label="Tipo de traslado"
                                    value={
                                        <TransferTypeBadge
                                            type={movement.transfer_type}
                                        />
                                    }
                                />
                               {/*  <SummaryItem
                                    label="Estado"
                                    value={<StatusBadge status={movement.status} />}
                                /> */}
                                <SummaryItem
                                    label="Fecha de registro"
                                    value={formatDateTime(movement.created_at)}
                                />
                               {/*  <SummaryItem
                                    label="Fecha de confirmación"
                                    value={
                                        movement.confirmed_at
                                            ? formatDateTime(movement.confirmed_at)
                                            : "—"
                                    }
                                /> */}
                                <SummaryItem
                                    label="Usuario responsable"
                                            value={getUserName(movement.users_stock_movements_created_byTousers?.name, users)}
                                />
                                {/* <SummaryItem
                                    label={
                                        movement.status === "cancelled"
                                            ? "Cancelado por"
                                            : "Confirmado por"
                                    }
                                    value={getUserName(
                                        movement.approved_by,
                                        users
                                    )}
                                /> */}
                            </div>

                            {movement.notes && (
                                <div className="mt-3 rounded-lg border bg-muted/20 px-3 py-2">
                                    <p className="text-xs text-muted-foreground">
                                        Notas
                                    </p>
                                    <p className="mt-0.5 text-sm text-foreground">
                                        {movement.notes}
                                    </p>
                                </div>
                            )}
                        </SectionCard>

                        <SectionCard
                            title="Productos transferidos"
                            description="Las cantidades se convierten a la unidad base según el factor de la unidad seleccionada."
                            bodyClassName="p-0"
                        >
                            {items.length === 0 ? (
                                <EmptyState
                                    compact
                                    icon={ArrowLeftRight}
                                    title="Sin ítems registrados"
                                    className="m-4"
                                />
                            ) : (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader className="bg-muted/40">
                                            <TableRow>
                                                <TableHead>Producto</TableHead>
                                                <TableHead>Unidad</TableHead>
                                                <TableHead className="text-right">
                                                    Factor
                                                </TableHead>
                                                <TableHead className="text-right">
                                                    Cantidad
                                                </TableHead>
                                                <TableHead className="text-right">
                                                    Equivalente base
                                                </TableHead>
                                                <TableHead className="text-right">
                                                    Costo unitario
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {items.map((item) => {
                                                const productName =
                                                    item.products?.name ??
                                                    "Producto";
                                                const model = item.products?.model;

                                                return (
                                                    <TableRow key={item.id}>
                                                        <TableCell>
                                                            <p className="font-medium">
                                                                {productName}
                                                            </p>
                                                            {model && (
                                                                <p className="text-xs text-muted-foreground">
                                                                    {item.products?.brands?.name} · {model}
                                                                </p>
                                                            )}
                                                        </TableCell>
                                                        <TableCell>
                                                            {item.product_units
                                                                ?.name ?? "—"}
                                                        </TableCell>
                                                        <TableCell className="text-right tabular-nums">
                                                            {formatNumber(
                                                                item.product_units
                                                                    ?.conversion_factor,
                                                                {
                                                                    maximumFractionDigits: 4,
                                                                }
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-right tabular-nums">
                                                            {formatNumber(
                                                                item.quantity,
                                                                quantityOptions
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-right tabular-nums">
                                                            {formatNumber(
                                                                item.unit_quantity,
                                                                quantityOptions
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-right tabular-nums">
                                                            {item.unit_cost == null
                                                                ? "—"
                                                                : formatNumber(
                                                                      item.unit_cost,
                                                                      quantityOptions
                                                                  )}
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </SectionCard>
                    </div>
                ) : null}
            </DialogContent>
        </Dialog>
    );
}
