"use client";

import { useCallback, useEffect, useState } from "react";
import { ListOrdered, Pencil, Plus, Power } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { RequirePermission } from "@/components/RequirePermission";
import { SectionCard } from "@/components/section-card";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { useProtectedRoute } from "@/hooks/useProtectedRoute";
import { showToast } from "@/hooks/useToast";
import { getSelectedCompanyId } from "@/modules/reports/utils/company";
import { purchaseSeriesService } from "@/modules/purchases/purchaseSeries/services/purchaseSeries.service";
import type { PurchaseSeries } from "@/modules/purchases/purchaseSeries/types/purchaseSeries.types";
import type { PaginationMeta } from "@/types/types";

function getErrorMessage(error: unknown, fallback: string) {
    const requestError = error as {
        response?: { data?: { message?: string | string[] } };
    };
    const message = requestError.response?.data?.message;
    return Array.isArray(message) ? message.join(" ") : message || fallback;
}

export default function PurchaseSeriesPage() {
    const { isLoading: routeLoading } = useProtectedRoute("purchases.read");
    const [companyId] = useState(() => getSelectedCompanyId() ?? undefined);
    const [rows, setRows] = useState<PurchaseSeries[]>([]);
    const [meta, setMeta] = useState<PaginationMeta | null>(null);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [formOpen, setFormOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState<PurchaseSeries | null>(null);
    const [seriesValue, setSeriesValue] = useState("");
    const [nextNumber, setNextNumber] = useState("1");
    const [isActive, setIsActive] = useState(true);
    const limit = 10;

    const fetchData = useCallback(async () => {
        if (!companyId) {
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            const response = await purchaseSeriesService.getAll({
                company_id: companyId,
                page,
                limit,
            });
            setRows(response.data.data);
            setMeta(response.data.meta);
        } catch (error) {
            console.error("Error cargando series de compra:", error);
            showToast("No se pudieron cargar las series de compra", "error");
        } finally {
            setLoading(false);
        }
    }, [companyId, page]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchData();
        }, 0);

        return () => clearTimeout(timer);
    }, [fetchData]);

    const openCreate = () => {
        setEditing(null);
        setSeriesValue("");
        setNextNumber("1");
        setIsActive(true);
        setFormOpen(true);
    };

    const openEdit = (row: PurchaseSeries) => {
        setEditing(row);
        setSeriesValue(row.series);
        setNextNumber(String(row.next_number));
        setIsActive(row.is_active);
        setFormOpen(true);
    };

    const handleSave = async () => {
        if (!companyId) {
            showToast("No existe empresa seleccionada", "error");
            return;
        }

        const series = seriesValue.trim().toUpperCase();
        if (!/^[A-Z0-9-]{1,10}$/.test(series)) {
            showToast(
                "La serie debe tener entre 1 y 10 caracteres alfanuméricos o guiones",
                "error"
            );
            return;
        }

        const parsedNext = Number(nextNumber);
        if (!Number.isInteger(parsedNext) || parsedNext < 1) {
            showToast("El siguiente número debe ser un entero mayor o igual a 1", "error");
            return;
        }

        setSaving(true);
        try {
            if (editing) {
                await purchaseSeriesService.update(editing.id, {
                    series,
                    next_number: parsedNext,
                    is_active: isActive,
                });
                showToast("Serie de compra actualizada correctamente", "success");
            } else {
                await purchaseSeriesService.create({
                    company_id: companyId,
                    series,
                    next_number: parsedNext,
                    is_active: isActive,
                });
                showToast("Serie de compra creada correctamente", "success");
            }
            setFormOpen(false);
            await fetchData();
        } catch (error) {
            showToast(
                getErrorMessage(error, "No se pudo guardar la serie de compra"),
                "error",
                5000
            );
        } finally {
            setSaving(false);
        }
    };

    const handleToggleActive = async (row: PurchaseSeries) => {
        try {
            await purchaseSeriesService.update(row.id, {
                is_active: !row.is_active,
            });
            showToast(
                row.is_active
                    ? "Serie de compra desactivada"
                    : "Serie de compra activada",
                "success"
            );
            await fetchData();
        } catch (error) {
            showToast(
                getErrorMessage(error, "No se pudo actualizar la serie"),
                "error"
            );
        }
    };

    if (routeLoading) {
        return (
            <div className="container mx-auto px-4 py-4">
                <Spinner />
            </div>
        );
    }

    return (
        <div className="container mx-auto space-y-4 px-4 py-6">
            <PageHeader
                title="Series de compra"
                description="Administra las series y correlativos de las compras para la empresa activa."
                icon={ListOrdered}
                actions={
                    <RequirePermission permission="purchases.update">
                        <Button type="button" onClick={openCreate}>
                            <Plus className="size-4" />
                            Nueva serie
                        </Button>
                    </RequirePermission>
                }
            />

            <SectionCard
                title="Series registradas"
                description="La serie seleccionada al crear una compra determina su numeración."
            >
                {loading ? (
                    <div className="flex min-h-40 items-center justify-center">
                        <Spinner />
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-md border">
                        <Table>
                            <TableHeader className="bg-muted/40">
                                <TableRow>
                                    <TableHead>Serie</TableHead>
                                    <TableHead className="text-right">Siguiente número</TableHead>
                                    <TableHead>Estado</TableHead>
                                    <TableHead>Actualizada</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rows.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={5}
                                            className="h-24 text-center text-muted-foreground"
                                        >
                                            No hay series de compra registradas. La primera compra creará S-001 automáticamente.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    rows.map((row) => (
                                        <TableRow key={row.id}>
                                            <TableCell className="font-semibold">{row.series}</TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {String(row.next_number).padStart(5, "0")}
                                            </TableCell>
                                            <TableCell>
                                                <span
                                                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                                                        row.is_active
                                                            ? "bg-emerald-50 text-emerald-700"
                                                            : "bg-muted text-muted-foreground"
                                                    }`}
                                                >
                                                    {row.is_active ? "Activa" : "Inactiva"}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                {row.updated_at
                                                    ? new Intl.DateTimeFormat("es-PE", {
                                                          dateStyle: "short",
                                                          timeStyle: "short",
                                                      }).format(new Date(row.updated_at))
                                                    : "—"}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <RequirePermission permission="purchases.update">
                                                    <div className="flex justify-end gap-2">
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => openEdit(row)}
                                                        >
                                                            <Pencil className="size-3.5" />
                                                            Editar
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => void handleToggleActive(row)}
                                                        >
                                                            <Power className="size-3.5" />
                                                            {row.is_active ? "Desactivar" : "Activar"}
                                                        </Button>
                                                    </div>
                                                </RequirePermission>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                )}

                <div className="mt-4 flex items-center justify-end gap-2">
                    <span className="text-sm text-muted-foreground">
                        Total: {meta?.total ?? 0}
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage((value) => value - 1)}
                    >
                        Anterior
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={page >= (meta?.totalPages ?? 1)}
                        onClick={() => setPage((value) => value + 1)}
                    >
                        Siguiente
                    </Button>
                </div>
            </SectionCard>

            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? "Editar serie de compra" : "Nueva serie de compra"}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="grid gap-4">
                        <div className="grid gap-1">
                            <label htmlFor="purchase-series-name" className="text-sm font-medium">
                                Serie
                            </label>
                            <Input
                                id="purchase-series-name"
                                value={seriesValue}
                                onChange={(event) => setSeriesValue(event.target.value.toUpperCase())}
                                placeholder="S-001"
                                maxLength={10}
                            />
                            <p className="text-xs text-muted-foreground">
                                Letras, números y guiones. Máximo 10 caracteres.
                            </p>
                        </div>

                        <div className="grid gap-1">
                            <label htmlFor="purchase-series-next" className="text-sm font-medium">
                                Siguiente número
                            </label>
                            <Input
                                id="purchase-series-next"
                                type="number"
                                min={1}
                                step={1}
                                value={nextNumber}
                                onChange={(event) => setNextNumber(event.target.value)}
                            />
                        </div>

                        <label className="flex items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                checked={isActive}
                                onChange={(event) => setIsActive(event.target.checked)}
                                className="size-4 rounded border-input"
                            />
                            Serie activa
                        </label>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setFormOpen(false)}
                            disabled={saving}
                        >
                            Cancelar
                        </Button>
                        <Button type="button" onClick={() => void handleSave()} disabled={saving}>
                            {saving ? "Guardando..." : "Guardar"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
