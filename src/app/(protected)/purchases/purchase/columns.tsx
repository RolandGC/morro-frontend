"use client"

import { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal, Pencil, Printer, Check, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { usePurchaseStore } from "@/modules/purchases/purchase/store/purchase.store"
import { purchaseDetailToForm } from "@/modules/purchases/purchase/utils"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { formatDate } from "@/hooks/dateFormat"
import { useToast } from "@/hooks/useToast"
import Swal from "sweetalert2"
import { Purchase } from "@/modules/purchases/purchase/types/purchase.types"
import { openBase64Pdf, translatePurchaseStatus } from "@/modules/purchases/purchase/utils"
import { purchaseService } from "@/modules/purchases/purchase/services/purchase.service"

interface ColumnsProps {
    fetchData: () => Promise<void>;
    canEdit?: boolean;
}

function PurchaseActions({
    purchase,
    fetchData,
    canEdit,
}: {
    purchase: Purchase;
    fetchData: () => Promise<void>;
    canEdit: boolean;
}) {
    const { notify } = useToast()
    const router = useRouter()
    const { openEdit } = usePurchaseStore()

    const handleEdit = async () => {
        try {
            const response = await purchaseService.getById(purchase.id)
            const detail = response.data
            if (detail.can_edit === false) {
                await Swal.fire({
                    title: "No se puede editar",
                    text:
                        detail.edit_block_reason ??
                        "La compra ya no se encuentra editable.",
                    icon: "warning",
                    confirmButtonText: "Aceptar",
                })
                return
            }

            openEdit(purchaseDetailToForm(detail), purchase.id, {
                status: detail.status,
                edit_context: detail.edit_context ?? null,
                detail,
            })
            router.push("/purchases/purchase/add")
        } catch (error) {
            console.error("Error preparando edición de compra:", error)
            await Swal.fire({
                title: "Error",
                text: "No se pudo cargar la compra para editar.",
                icon: "error",
                confirmButtonText: "Aceptar",
            })
        }
    }

    const handleConfirm = async () => {
        const result = await Swal.fire({
            title: "¿Estás seguro?",
            text: `Se confirmará la compra "${purchase.reference_doc}".`,
            icon: "info",
            showCancelButton: true,
            confirmButtonText: "Sí, confirmar",
            cancelButtonText: "Cancelar",
            reverseButtons: true,
            customClass: {
                confirmButton:
                    "bg-green-600 hover:bg-gray-300 text-white font-medium px-4 py-2 rounded-lg ml-2",
                cancelButton:
                    "bg-gray-500 hover:bg-gray-600 text-white font-medium px-4 py-2 rounded-lg mr-2",
            },
            buttonsStyling: false,
        })

        if (!result.isConfirmed) return

        try {
            await purchaseService.complete(purchase.id)
            await Swal.fire({
                title: "¡Confirmado!",
                text: "La compra fue confirmada correctamente.",
                icon: "success",
                confirmButtonText: "Aceptar",
            })
            notify("Compra confirmada correctamente", "success", 3000)
            await fetchData()
        } catch (error) {
            await Swal.fire({
                title: "Error",
                text: "No se pudo confirmar la compra.",
                icon: "error",
            })
            notify("Error al confirmar la compra", "error", 3000)
            console.error(error)
        }
    }

    const handleCancel = async () => {
        const result = await Swal.fire({
            title: "¿Cancelar compra?",
            text: `Se cancelará la compra "${purchase.reference_doc}".`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, cancelar",
            cancelButtonText: "No, volver",
            reverseButtons: true,
            customClass: {
                confirmButton:
                    "bg-red-600 hover:bg-red-700 text-white font-medium px-4 py-2 rounded-lg ml-2",
                cancelButton:
                    "bg-gray-500 hover:bg-gray-600 text-white font-medium px-4 py-2 rounded-lg mr-2",
            },
            buttonsStyling: false,
        })

        if (!result.isConfirmed) return

        try {
            await purchaseService.cancel(purchase.id)
            await Swal.fire({
                title: "¡Cancelado!",
                text: "La compra fue cancelada correctamente.",
                icon: "success",
                confirmButtonText: "Aceptar",
            })
            notify("Compra cancelada correctamente", "success", 3000)
            await fetchData()
        } catch (error) {
            await Swal.fire({
                title: "Error",
                text: "No se pudo cancelar la compra.",
                icon: "error",
            })
            notify("Error al cancelar la compra", "error", 3000)
            console.error(error)
        }
    }

    const handlePrint = async () => {
        try {
            const response = await purchaseService.getReceipt(purchase.id)
            const base64 = response.data?.base64
            if (!base64) {
                throw new Error("No se recibió el comprobante.")
            }
            openBase64Pdf(base64)
            notify("Comprobante generado correctamente", "success", 3000)
        } catch (error) {
            console.error("Error al generar el comprobante de compra:", error)
            await Swal.fire({
                title: "Error",
                text: "No se pudo generar el comprobante de compra.",
                icon: "error",
            })
            notify("Error al generar el comprobante de compra", "error", 3000)
        }
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    title="Acciones"
                >
                    <MoreHorizontal className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                <DropdownMenuSeparator />

                <DropdownMenuItem
                    onClick={handlePrint}
                    className="cursor-pointer"
                >
                    <Printer className="mr-2 h-4 w-4 text-gray-600" />
                    Imprimir comprobante
                </DropdownMenuItem>

                {canEdit && (
                    <DropdownMenuItem
                        onClick={handleEdit}
                        className="cursor-pointer"
                        disabled={purchase.status === "cancelled"}
                    >
                        <Pencil className="mr-2 h-4 w-4 text-blue-600" />
                        Editar compra
                    </DropdownMenuItem>
                )}

                <DropdownMenuItem
                    onClick={handleConfirm}
                    className="cursor-pointer"
                    disabled={purchase.status !== "pending"}
                >
                    <Check className="mr-2 h-4 w-4 text-green-600" />
                    Confirmar compra
                </DropdownMenuItem>

                <DropdownMenuItem
                    onClick={handleCancel}
                    className="cursor-pointer"
                    disabled={purchase.status !== "pending"}
                >
                    <X className="mr-2 h-4 w-4 text-red-600" />
                    Cancelar compra
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export const getColumns = ({ fetchData, canEdit = true }: ColumnsProps): ColumnDef<Purchase>[] => [
    {
        accessorFn: (row) => row.series + "-" + row.number,
        id: "Serie",
        header: "Serie",
    },
    {
        accessorFn: (row) => row.reference_doc,
        id: "Doc. referencia",
        header: "Doc. referencia",
    },
    {
        accessorFn: (row) => row.suppliers?.name,
        id: "Proveedor",
        header: "Proveedor",
    },
    {
        accessorFn: (row) => row.companies.trade_name,
        id: "Empresa",
        header: "Empresa",
    },
    {
        accessorFn: (row) => translatePurchaseStatus(row.status),
        id: "Estado",
        header: "Estado",
    },
    {
        accessorFn: (row) => formatDate(row?.created_at),
        id: "Fecha de compra",
        header: "Fecha de compra",
    },
    {
        id: "Opciones",
        header: "Opciones",
        cell: ({ row }) => (
            <PurchaseActions
                purchase={row.original}
                fetchData={fetchData}
                canEdit={canEdit}
            />
        ),
    },
]
