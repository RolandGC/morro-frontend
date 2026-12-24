"use client";

import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Download, Eye, Loader2, LockKeyhole, Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";
import { useToast } from "@/hooks/useToast";
import { base64ToBlob, downloadBase64File } from "@/modules/reports/utils/download";
import { cashboxService } from "@/modules/finances/cashbox/services/cashbox.service";
import type { Cashbox } from "@/modules/finances/cashbox/types/cashbox.types";
import {
    formatCashSessionDateTime,
    getCashSessionCashAccountSummary,
} from "@/modules/finances/cashbox/utils/cashSessionMovements";
import { cash_session_status } from "@/types/types";
import { getCashSessionErrorMessage } from "@/modules/finances/cashbox/utils/cashSessionError";

interface ColumnsProps {
    onView: (session: Cashbox) => void;
    onClose: (session: Cashbox) => void;
    canClose: boolean;
    canExport: boolean;
    currentUserId: string | null;
}

export const getColumns = ({
    onView,
    onClose,
    canClose,
    canExport,
    currentUserId,
}: ColumnsProps): ColumnDef<Cashbox>[] => [
    {
        accessorFn: (row) => row.id.slice(0, 8),
        id: "Sesión",
        header: "Sesión",
    },
    {
        accessorFn: (row) => row.users?.name ?? "—",
        id: "Usuario",
        header: "Usuario",
    },
    {
        accessorFn: (row) => row.warehouses?.name ?? "—",
        id: "Almacén",
        header: "Almacén",
    },
    {
        accessorFn: (row) => row.companies?.trade_name ?? "—",
        id: "Empresa",
        header: "Empresa",
    },
    {
        accessorFn: (row) => formatCashSessionDateTime(row.opened_at),
        id: "Apertura",
        header: "Apertura",
    },
    {
        accessorFn: (row) => formatCashSessionDateTime(row.closed_at),
        id: "Cierre",
        header: "Cierre",
    },
    {
        accessorFn: (row) => row.status,
        id: "Estado",
        header: "Estado",
        cell: ({ row }) => {
            const isOpen = row.original.status === cash_session_status.open;
            return (
                <div className="flex flex-wrap items-center gap-1">
                    <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${
                            isOpen
                                ? "bg-emerald-500/15 text-emerald-700"
                                : "bg-muted text-muted-foreground"
                        }`}
                    >
                        {isOpen ? "Abierta" : "Cerrada"}
                    </span>
                    {row.original.edited_after_close && (
                        <span
                            className="rounded-full bg-amber-500/15 px-2 py-1 text-xs font-semibold text-amber-700"
                            title={
                                row.original.last_edited_at
                                    ? `Editada después del cierre: ${formatCashSessionDateTime(
                                          row.original.last_edited_at
                                      )}`
                                    : "Editada después del cierre"
                            }
                        >
                            Editada tras cierre
                        </span>
                    )}
                </div>
            );
        },
    },
    {
        id: "Esperado",
        header: "Saldo esperado",
        cell: ({ row }) => {
            const total = getCashSessionCashAccountSummary(row.original).reduce(
                (sum, item) => sum + item.expected_amount,
                0
            );
            return <span className="money">{formatCurrency(total)}</span>;
        },
    },
    {
        id: "Declarado",
        header: "Declarado",
        cell: ({ row }) => {
            const rows = getCashSessionCashAccountSummary(row.original);
            const hasDeclared = rows.some((item) => item.declared_amount !== null);
            if (!hasDeclared) return <span className="text-muted-foreground">—</span>;
            const total = rows.reduce(
                (sum, item) => sum + (item.declared_amount ?? 0),
                0
            );
            return <span className="money">{formatCurrency(total)}</span>;
        },
    },
    {
        id: "Diferencia",
        header: "Diferencia",
        cell: ({ row }) => {
            const rows = getCashSessionCashAccountSummary(row.original);
            const hasDeclared = rows.some((item) => item.declared_amount !== null);
            if (!hasDeclared) return <span className="text-muted-foreground">—</span>;

            const total = rows
                .filter((item) => item.declared_amount !== null)
                .reduce(
                    (sum, item) =>
                        sum + (item.declared_amount! - item.expected_amount),
                    0
                );

            return (
                <span
                    className={`money font-semibold ${
                        total < 0
                            ? "text-red-600"
                            : total > 0
                              ? "text-emerald-600"
                              : ""
                    }`}
                >
                    {formatCurrency(total)}
                </span>
            );
        },
    },
    {
        id: "Acciones",
        header: "Acciones",
        cell: ({ row }) => {
            const session = row.original;
            const isOpen = session.status === cash_session_status.open;
            const isOwnSession = session.user_id === currentUserId;

            return (
                <div className="flex gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        title="Ver detalle"
                        onClick={() => onView(session)}
                    >
                        <Eye className="size-4" />
                    </Button>
                    {canExport && (
                        <>
                            <ExportReportButton sessionId={session.id} />
                            <PrintClosureButton sessionId={session.id} />
                        </>
                    )}
                    {isOpen && canClose && isOwnSession && (
                        <Button
                            variant="ghost"
                            size="icon"
                            title="Cerrar caja"
                            onClick={() => onClose(session)}
                        >
                            <LockKeyhole className="size-4" />
                        </Button>
                    )}
                    {isOpen && canClose && !isOwnSession && (
                        <Button
                            variant="ghost"
                            size="icon"
                            title="Solo el usuario que abrió la sesión puede cerrarla"
                            disabled
                        >
                            <LockKeyhole className="size-4 opacity-40" />
                        </Button>
                    )}
                </div>
            );
        },
    },
];

function ExportReportButton({ sessionId }: { sessionId: string }) {
    const [loading, setLoading] = useState(false);
    const { notify } = useToast();

    const handleExport = async () => {
        setLoading(true);
        try {
            const response = await cashboxService.exportReport(sessionId);
            downloadBase64File(response.data);
            notify("Reporte de caja generado correctamente", "success", 3000);
        } catch (error) {
            notify(
                getCashSessionErrorMessage(
                    error,
                    "No se pudo generar el reporte de caja"
                ),
                "error",
                5000
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <Button
            variant="ghost"
            size="icon"
            title="Exportar reporte"
            onClick={() => void handleExport()}
            disabled={loading}
        >
            {loading ? (
                <Loader2 className="size-4 animate-spin" />
            ) : (
                <Download className="size-4" />
            )}
        </Button>
    );
}

function PrintClosureButton({ sessionId }: { sessionId: string }) {
    const [loading, setLoading] = useState(false);
    const { notify } = useToast();

    const handlePrint = async () => {
        const newTab = window.open("", "_blank");
        if (!newTab) {
            notify(
                "El navegador bloqueó la nueva pestaña. Habilita las ventanas emergentes e inténtalo nuevamente.",
                "error",
                5000
            );
            return;
        }

        newTab.document.title = "Cierre de caja";
        setLoading(true);
        try {
            const response = await cashboxService.exportClosure(sessionId);
            if (!response.data?.base64) {
                throw new Error("No se recibió el documento de cierre de caja");
            }

            const blob = base64ToBlob(
                response.data.base64,
                response.data.mime_type || "application/pdf"
            );
            const url = URL.createObjectURL(blob);
            newTab.location.href = url;
            window.setTimeout(() => URL.revokeObjectURL(url), 60000);
            notify("Resumen de cierre de caja generado correctamente", "success", 3000);
        } catch (error) {
            newTab.close();
            notify(
                getCashSessionErrorMessage(
                    error,
                    "No se pudo generar el resumen de cierre de caja"
                ),
                "error",
                5000
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <Button
            variant="ghost"
            size="icon"
            title="Imprimir resumen de cierre de caja"
            onClick={() => void handlePrint()}
            disabled={loading}
        >
            {loading ? (
                <Loader2 className="size-4 animate-spin" />
            ) : (
                <Printer className="size-4" />
            )}
        </Button>
    );
}
