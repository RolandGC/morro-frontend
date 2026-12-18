"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Eye } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/hooks/dateFormat";
import { formatCurrency, formatNumber } from "@/lib/format";
import { REFERENCE_TYPE_LABELS } from "@/modules/inventory/kardex/constants/kardex.constants";
import { KardexMovementBadge } from "@/modules/inventory/kardex/components/KardexMovementBadge";
import { useKardexStore } from "@/modules/inventory/kardex/store/kardex.store";
import type { KardexEntry } from "@/modules/inventory/kardex/types/kardex.types";

const quantityOptions: Intl.NumberFormatOptions = {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
};

function ViewKardexButton({ id }: { id: string }) {
    const { openDetail } = useKardexStore();

    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={() => openDetail(id)}
            title="Ver detalle"
        >
            <Eye className="size-4" />
        </Button>
    );
}

export const getColumns = (): ColumnDef<KardexEntry, unknown>[] => [
    {
        accessorFn: (row) => row.created_at,
        id: "fecha",
        header: "Fecha",
        cell: ({ getValue }) => formatDateTime(getValue<string>()),
    },
    {
        accessorFn: (row) => row.products?.name ?? "Producto",
        id: "producto",
        header: "Producto",
        cell: ({ row }) => (
            <div className="min-w-48">
                <p className="font-medium">
                    {row.original.products?.name ?? "Producto"}
                </p>
                {row.original.products?.model && (
                    <p className="text-xs text-muted-foreground">
                        {row.original.products.brands.name} - {row.original.products.model}
                    </p>
                )}
            </div>
        ),
    },
    {
        accessorFn: (row) => row.warehouses?.name ?? "—",
        id: "almacen",
        header: "Almacén",
    },
    {
        accessorFn: (row) => row.movement_type,
        id: "tipo",
        header: "Tipo",
        cell: ({ row }) => (
            <KardexMovementBadge type={row.original.movement_type} />
        ),
    },
    {
        accessorFn: (row) => Number(row.quantity_in ?? 0),
        id: "entrada",
        header: "Entrada",
        cell: ({ getValue }) => (
            <span className="tabular-nums text-emerald-700">
                {formatNumber(getValue<number>(), quantityOptions)}
            </span>
        ),
    },
    {
        accessorFn: (row) => Number(row.quantity_out ?? 0),
        id: "salida",
        header: "Salida",
        cell: ({ getValue }) => (
            <span className="tabular-nums text-rose-700">
                {formatNumber(getValue<number>(), quantityOptions)}
            </span>
        ),
    },
    {
        accessorFn: (row) => Number(row.stock_after ?? 0),
        id: "saldo",
        header: "Saldo",
        cell: ({ getValue }) =>
            formatNumber(getValue<number>(), quantityOptions),
    },
    {
        accessorFn: (row) => Number(row.unit_cost ?? 0),
        id: "costo",
        header: "Costo unitario",
        cell: ({ getValue }) => formatCurrency(getValue<number>()),
    },
    {
        accessorFn: (row) => row.reference_type,
        id: "referencia",
        header: "Referencia",
        cell: ({ row }) => {
            const type = row.original.reference_type;
            return (
                <span
                    className="text-muted-foreground"
                    title={row.original.reference_id ?? ""}
                >
                    {type ? (REFERENCE_TYPE_LABELS[type] ?? type) : "—"}
                </span>
            );
        },
    },
    {
        id: "opciones",
        header: "Opciones",
        cell: ({ row }) => <ViewKardexButton id={row.original.id} />,
    },
];
