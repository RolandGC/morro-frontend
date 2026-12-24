"use client";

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
import { AlertTriangle } from "lucide-react";

import { formatCurrency } from "@/lib/format";

import type { Cashbox } from "../types/cashbox.types";
import {
    formatCashSessionDateTime,
    getCashSessionAccountSummary,
    getCashSessionMovements,
} from "../utils/cashSessionMovements";

interface CashSessionDetailModalProps {
    session: Cashbox | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const formatDateTime = formatCashSessionDateTime;

export function CashSessionDetailModal({
    session,
    open,
    onOpenChange,
}: CashSessionDetailModalProps) {
    const rows = getCashSessionAccountSummary(session);
    const movements = getCashSessionMovements(session);

    const totals = rows.reduce(
        (acc, row) => ({
            opening_amount: acc.opening_amount + row.opening_amount,
            collected_amount: acc.collected_amount + row.collected_amount,
            expected_amount: acc.expected_amount + row.expected_amount,
            declared_amount:
                acc.declared_amount +
                (row.declared_amount ?? 0),
            difference:
                acc.difference + (row.difference ?? 0),
        }),
        {
            opening_amount: 0,
            collected_amount: 0,
            expected_amount: 0,
            declared_amount: 0,
            difference: 0,
        }
    );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                aria-describedby={undefined}
                className="max-h-[90vh] overflow-y-auto sm:max-w-3xl lg:max-w-5xl"
            >
                <DialogHeader>
                    <DialogTitle className="font-bold text-xl">
                        Detalle de sesión de caja
                    </DialogTitle>
                </DialogHeader>

                {!session ? (
                    <p className="text-sm text-muted-foreground">
                        No hay información para mostrar.
                    </p>
                ) : (
                    <div className="flex flex-col gap-5">
                        <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/20 p-4 text-sm sm:grid-cols-4">
                            <div>
                                <p className="text-muted-foreground">Usuario</p>
                                <p className="font-medium">
                                    {session.users?.name ?? "—"}
                                </p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Almacén</p>
                                <p className="font-medium">
                                    {session.warehouses?.name ?? "—"}
                                </p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Apertura</p>
                                <p className="font-medium">
                                    {formatDateTime(session.opened_at)}
                                </p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Cierre</p>
                                <p className="font-medium">
                                    {formatDateTime(session.closed_at)}
                                </p>
                            </div>
                        </div>

                        {session.edited_after_close && (
                            <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
                                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                                <div>
                                    <p className="font-semibold">
                                        Sesión editada después del cierre
                                    </p>
                                    <p className="text-xs">
                                        El saldo esperado y la diferencia se recalcularon
                                        con los movimientos actuales; el monto declarado
                                        original se conserva.
                                        {session.last_edited_at
                                            ? ` Última edición: ${formatDateTime(
                                                  session.last_edited_at
                                              )}.`
                                            : ""}
                                    </p>
                                </div>
                            </div>
                        )}

                        <section className="overflow-hidden rounded-md border">
                            <h3 className="border-b bg-muted/40 px-3 py-2 text-sm font-semibold">
                                Conciliación por cuenta
                            </h3>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Cuenta</TableHead>
                                        <TableHead className="text-right">
                                            Apertura
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Movimientos
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Esperado
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Declarado
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Diferencia
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {rows.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={6}
                                                className="h-20 text-center text-muted-foreground"
                                            >
                                                Sin cuentas registradas.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        rows.map((row) => (
                                            <TableRow key={row.payment_account_id}>
                                                <TableCell className="font-medium">
                                                    {row.payment_account_name}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {formatCurrency(row.opening_amount)}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {formatCurrency(row.collected_amount)}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {formatCurrency(row.expected_amount)}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {row.declared_amount === null
                                                        ? "—"
                                                        : formatCurrency(
                                                              row.declared_amount
                                                          )}
                                                </TableCell>
                                                <TableCell
                                                    className={`text-right font-medium ${
                                                        row.difference !== null &&
                                                        row.difference < 0
                                                            ? "text-red-600"
                                                            : row.difference !== null &&
                                                                row.difference > 0
                                                              ? "text-emerald-600"
                                                              : ""
                                                    }`}
                                                >
                                                    {row.difference === null
                                                        ? "—"
                                                        : formatCurrency(row.difference)}
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                        <TableRow className="border-t-2 bg-muted/40 font-bold">
                                            <TableCell>TOTAL</TableCell>

                                            <TableCell className="text-right">
                                                {formatCurrency(totals.opening_amount)}
                                            </TableCell>

                                            <TableCell className="text-right">
                                                {formatCurrency(totals.collected_amount)}
                                            </TableCell>

                                            <TableCell className="text-right">
                                                {formatCurrency(totals.expected_amount)}
                                            </TableCell>

                                            <TableCell className="text-right">
                                                {rows.some((row) => row.declared_amount !== null)
                                                    ? formatCurrency(totals.declared_amount)
                                                    : "—"}
                                            </TableCell>

                                            <TableCell
                                                className={`text-right ${totals.difference < 0
                                                        ? "text-red-600"
                                                        : totals.difference > 0
                                                            ? "text-emerald-600"
                                                            : ""
                                                    }`}
                                            >
                                                {rows.some((row) => row.difference !== null)
                                                    ? formatCurrency(totals.difference)
                                                    : "—"}
                                            </TableCell>
                                        </TableRow>
                                </TableBody>
                            </Table>
                        </section>

                        <section className="overflow-hidden rounded-md border">
                            <h3 className="border-b bg-muted/40 px-3 py-2 text-sm font-semibold">
                                Movimientos ({movements.length})
                            </h3>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Fecha</TableHead>
                                        <TableHead>Tipo</TableHead>
                                        <TableHead>Nota de pedido</TableHead>
                                        <TableHead>Cuenta</TableHead>
                                        <TableHead>Descripción</TableHead>
                                        <TableHead className="text-right">
                                            Importe
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {movements.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={6}
                                                className="h-20 text-center text-muted-foreground"
                                            >
                                                No hay movimientos vinculados a esta
                                                sesión.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        movements.map((movement) => (
                                            <TableRow key={movement.id}>
                                                <TableCell>
                                                    {formatDateTime(
                                                        movement.payment_date
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    {movement.type === "sale_payment"
                                                        ? "Venta"
                                                        : movement.type === "refund"
                                                            ? "Devolución"
                                                            : "Cobro"}
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    {movement.order_note_label ?? "—"}
                                                </TableCell>
                                                <TableCell>
                                                    {movement.payment_account_name}
                                                </TableCell>
                                                <TableCell>
                                                    {movement.description}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {formatCurrency(movement.amount)}
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </section>

                        {session.notes && (
                            <p className="rounded-md border bg-muted/20 p-3 text-sm">
                                <span className="font-semibold">Observaciones: </span>
                                {session.notes}
                            </p>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
