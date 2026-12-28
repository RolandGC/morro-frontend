"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Check, Eye, MoreHorizontal, X } from "lucide-react";
import Swal from "sweetalert2";

import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDateTime } from "@/hooks/dateFormat";
import { usePermission } from "@/hooks/usePermission";
import { useToast } from "@/hooks/useToast";
import { confirmAction } from "@/lib/swal";
import type { Company } from "@/modules/core/companies/types/company.type";
import type { User } from "@/modules/core/user/types/user.types";
import { stockMovementService } from "@/modules/inventory/stockMovement/services/stockMovement.service";
import { useStockMovementStore } from "@/modules/inventory/stockMovement/store/stockMovement.store";
import type { StockMovement } from "@/modules/inventory/stockMovement/types/stockMovement.type";
import {
    StatusBadge,
    TransferTypeBadge,
    getApiErrorMessage,
    getUserName,
} from "@/modules/inventory/stockMovement/utils/stockMovement.utils";
import type {
    SourceOption,
    TransferContext,
} from "@/modules/inventory/stockMovement/utils/stockMovementContext";
import { getCompanyName } from "@/modules/inventory/stockMovement/utils/stockMovementContext";
import {
    getMovementRequirements,
    validateSourceStockAvailability,
} from "@/modules/inventory/stockMovement/utils/stockAvailability";
import { stock_movement_status } from "@/types/types";

interface ColumnsProps {
    users: User[];
    companies: Company[];
    context: TransferContext | null;
    sourceOptions: SourceOption[];
}

interface ActionsProps {
    movement: StockMovement;
    companies: Company[];
    context: TransferContext | null;
    sourceOptions: SourceOption[];
}

function StockMovementActions({
    movement,
    companies,
    context,
    sourceOptions,
}: ActionsProps) {
    const { notify } = useToast();
    const { can } = usePermission();
    const { openDetail, triggerRefresh } = useStockMovementStore();

    const origin =
        movement.warehouses_stock_movements_source_warehouse_idTowarehouses
            ?.name ?? "origen";
    const target =
        movement.warehouses_stock_movements_target_warehouse_idTowarehouses
            ?.name ?? "destino";
    const sourceCompany = getCompanyName(movement.source_company_id, companies);

    const showError = async (message: string) => {
        notify(message, "error");
        await Swal.fire({ title: "Error", text: message, icon: "error" });
    };

    /**
     * Revalida el movimiento y el stock real en `(empresa_origen, almacén_origen)`
     * justo antes de confirmar, para no operar con existencias desactualizadas
     * ni con un origen/destino ajenos al contexto de la sesión.
     */
    const handleComplete = async () => {
        const result = await confirmAction(
            "Confirmar transferencia",
            `Se descontará el stock de "${origin}" (${sourceCompany}) y se incrementará el de "${target}" (${context?.companyName ?? "empresa activa"}). Esta acción no se puede deshacer directamente.`,
            "Sí, confirmar"
        );

        if (!result.isConfirmed) return;

        try {
            if (!context) {
                await showError(
                    "No se pudo determinar la empresa y el almacén de destino de la sesión"
                );
                return;
            }

            const freshResponse = await stockMovementService.getById(
                movement.id
            );
            if (freshResponse.status !== 200) {
                throw new Error("No se pudo verificar el traspaso actualizado");
            }

            const fresh = freshResponse.data;

            if (fresh.status !== stock_movement_status.pending) {
                await showError("El traspaso ya no está en estado pendiente");
                return;
            }

            const isConsistent =
                fresh.target_company_id === context.companyId &&
                fresh.target_warehouse_id === context.warehouseId &&
                Boolean(fresh.source_company_id) &&
                Boolean(fresh.source_warehouse_id) &&
                fresh.source_warehouse_id !== context.warehouseId &&
                sourceOptions.some(
                    (option) =>
                        option.warehouseId === fresh.source_warehouse_id &&
                        option.companyId === fresh.source_company_id
                );

            if (!isConsistent) {
                await showError(
                    "El traspaso no corresponde a un almacén de origen registrado o su destino no es el almacén de la sesión"
                );
                return;
            }

            const requirements = getMovementRequirements(
                fresh.stock_movement_items
            );
            const { shortages, fetchFailed } =
                await validateSourceStockAvailability(
                    fresh.source_company_id as string,
                    fresh.source_warehouse_id,
                    requirements
                );

            if (fetchFailed) {
                await showError(
                    `No se pudo validar el stock en "${origin}". Intente nuevamente.`
                );
                return;
            }

            if (shortages.length > 0) {
                await showError(
                    `No se puede confirmar la transferencia. ${shortages
                        .map((shortage) => shortage.message)
                        .join(" ")}`
                );
                return;
            }

            const response = await stockMovementService.complete(movement.id);

            if (response.status !== 200 && response.status !== 201) {
                throw new Error("Respuesta inesperada al confirmar");
            }

            notify("Transferencia confirmada correctamente", "success");
            triggerRefresh();
        } catch (error) {
            const message = getApiErrorMessage(
                error,
                "No se pudo confirmar la transferencia"
            );
            console.error("Error confirmando transferencia:", error);
            await showError(message);
        }
    };

    const handleCancel = async () => {
        const isConfirmed = movement.status === stock_movement_status.confirmed;

        const result = await Swal.fire({
            title: "¿Cancelar transferencia?",
            text: isConfirmed
                ? `Se revertirá el stock movido de "${origin}" a "${target}". El destino debe contar con stock suficiente.`
                : `Se cancelará el traspaso pendiente de "${origin}" a "${target}".`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, cancelar",
            cancelButtonText: "No, volver",
            reverseButtons: true,
            buttonsStyling: false,
            customClass: {
                confirmButton:
                    "bg-red-600 hover:bg-red-700 text-white font-medium px-4 py-2 rounded-lg ml-2",
                cancelButton:
                    "bg-gray-500 hover:bg-gray-600 text-white font-medium px-4 py-2 rounded-lg mr-2",
            },
        });

        if (!result.isConfirmed) return;

        try {
            const response = await stockMovementService.cancel(movement.id);

            if (response.status !== 200 && response.status !== 201) {
                throw new Error("Respuesta inesperada al cancelar");
            }

            notify("Transferencia cancelada correctamente", "success");
            triggerRefresh();
        } catch (error) {
            const message = getApiErrorMessage(
                error,
                "No se pudo cancelar la transferencia"
            );
            console.error("Error cancelando transferencia:", error);
            notify(message, "error");
            await Swal.fire({ title: "Error", text: message, icon: "error" });
        }
    };

    const canComplete =
        movement.status === stock_movement_status.pending &&
        can("stock-movements.complete");
    const canCancel =
        (movement.status === stock_movement_status.pending ||
            movement.status === stock_movement_status.confirmed) &&
        can("stock-movements.cancel");

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    title="Acciones"
                >
                    <MoreHorizontal className="size-4" />
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                <DropdownMenuSeparator />

                <DropdownMenuItem
                    className="cursor-pointer"
                    onClick={() => openDetail(movement.id)}
                >
                    <Eye className="mr-2 size-4 text-muted-foreground" />
                    Ver detalle
                </DropdownMenuItem>

                {canComplete && (
                    <DropdownMenuItem
                        className="cursor-pointer text-emerald-700 focus:text-emerald-700"
                        onClick={() => void handleComplete()}
                    >
                        <Check className="mr-2 size-4" />
                        Confirmar traspaso
                    </DropdownMenuItem>
                )}

                {canCancel && (
                    <DropdownMenuItem
                        className="cursor-pointer text-red-600 focus:text-red-600"
                        onClick={() => void handleCancel()}
                    >
                        <X className="mr-2 size-4" />
                        Cancelar traspaso
                    </DropdownMenuItem>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export const getColumns = ({
    users,
    companies,
    context,
    sourceOptions,
}: ColumnsProps): ColumnDef<StockMovement, unknown>[] => [
    {
        accessorFn: (row) =>
            row.warehouses_stock_movements_source_warehouse_idTowarehouses?.name ??
            "—",
        id: "origen",
        header: "Almacén origen",
    },
    /* {
        accessorFn: (row) => getCompanyName(row.source_company_id, companies),
        id: "empresa_origen",
        header: "Empresa origen",
    }, */
    {
        accessorFn: (row) =>
            row.warehouses_stock_movements_target_warehouse_idTowarehouses?.name ??
            "—",
        id: "destino",
        header: "Almacén destino",
    },
    /* {
        accessorFn: (row) => getCompanyName(row.target_company_id, companies),
        id: "empresa_destino",
        header: "Empresa destino",
    }, */
    {
        accessorFn: (row) => row.transfer_type,
        id: "tipo",
        header: "Tipo",
        cell: ({ row }) => (
            <TransferTypeBadge type={row.original.transfer_type} />
        ),
    },
    /* {
        accessorFn: (row) => row.status,
        id: "estado",
        header: "Estado",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
    }, */
    {
        accessorFn: (row) => formatDateTime(row.created_at),
        id: "fecha_registro",
        header: "Fecha de registro",
    },
    /* {
        accessorFn: (row) =>
            row.confirmed_at ? formatDateTime(row.confirmed_at) : "—",
        id: "fecha_confirmacion",
        header: "Confirmado",
    }, */
    {
        accessorFn: (row) => row.users_stock_movements_created_byTousers?.name ?? "—",
        id: "responsable",
        header: "Responsable",
    },
    {
        accessorFn: (row) => row.stock_movement_items?.length ?? 0,
        id: "items",
        header: "Ítems",
        cell: ({ getValue }) => String(getValue<number>()),
    },
    {
        accessorFn: (row) => row.notes ?? "—",
        id: "notas",
        header: "Notas",
    },
    {
        id: "opciones",
        header: "Opciones",
        cell: ({ row }) => (
            <StockMovementActions
                movement={row.original}
                companies={companies}
                context={context}
                sourceOptions={sourceOptions}
            />
        ),
    },
];
