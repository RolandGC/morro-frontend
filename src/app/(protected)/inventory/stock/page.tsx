"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Boxes, Search } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { RequirePermission } from "@/components/RequirePermission";
import { SectionCard } from "@/components/section-card";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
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
import { warehouseService } from "@/modules/core/warehouses/services/warehouse.service";
import type { Warehouse } from "@/modules/core/warehouses/types/warehouse.types";
import { warehouseStockService } from "@/modules/inventory/warehouseStock/services/warehouseStock.service";
import type { WarehouseStockRecord } from "@/modules/inventory/warehouseStock/types/warehouseStock.types";
import {
    getSelectedCompanyId,
    getSelectedWarehouseId,
} from "@/modules/reports/utils/company";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { PaginationMeta } from "@/types/types";

export default function CompanyStockPage() {
    const { isLoading: routeLoading } = useProtectedRoute("warehouse-stock.read");
    const [companyId] = useState(() => getSelectedCompanyId() ?? undefined);
    const [warehouseId, setWarehouseId] = useState(
        () => getSelectedWarehouseId() ?? ""
    );
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [rows, setRows] = useState<WarehouseStockRecord[]>([]);
    const [meta, setMeta] = useState<PaginationMeta | null>(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const limit = 20;

    const fetchData = useCallback(async () => {
        if (!companyId || !warehouseId) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const response = await warehouseStockService.getAll({
                company_id: companyId,
                warehouse_id: warehouseId,
                page,
                limit,
            });
            setRows(response.data.data);
            setMeta(response.data.meta);
        } catch (error) {
            console.error("Error cargando stock de empresa:", error);
            showToast("No se pudo cargar el stock de la empresa", "error");
        } finally {
            setLoading(false);
        }
    }, [companyId, warehouseId, page]);

    useEffect(() => {
        if (!companyId) return;
        void warehouseService
            .getAll({
                company_id: companyId,
                is_active: true,
                limit: 100,
            })
            .then((response) => {
                setWarehouses(response.data.data);
                if (!warehouseId && response.data.data[0]) {
                    setWarehouseId(response.data.data[0].id);
                }
            })
            .catch((error) => {
                console.error("Error cargando almacenes:", error);
            });
    }, [companyId, warehouseId]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchData();
        }, 0);

        return () => clearTimeout(timer);
    }, [fetchData]);

    const filteredRows = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return rows;
        return rows.filter((row) => {
            const name = row.products?.name?.toLowerCase() ?? "";
            const model = row.products?.model?.toLowerCase() ?? "";
            return name.includes(term) || model.includes(term);
        });
    }, [rows, search]);

    if (routeLoading) {
        return <div className="container mx-auto px-4 py-4"><Spinner /></div>;
    }

    return (
        <div className="container mx-auto space-y-4 px-4 py-6">
            <PageHeader
                title="Stock de la empresa"
                description="Existencias por empresa y almacén."
                icon={Boxes}
                actions={
                    <RequirePermission permission="stock-adjustments.create">
                        <Button asChild>
                            <Link href="/inventory/stock_adjustments">
                                Ajustar stock
                            </Link>
                        </Button>
                    </RequirePermission>
                }
            />

            <SectionCard
                title="Existencias"
                description="Selecciona el almacén para consultar sus productos y cantidades."
            >
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="flex min-w-0 flex-col gap-1">
                        <label className="text-xs text-muted-foreground" htmlFor="stock-warehouse">
                            Almacén
                        </label>
                        <select
                            id="stock-warehouse"
                            value={warehouseId}
                            onChange={(event) => {
                                setWarehouseId(event.target.value);
                                setPage(1);
                            }}
                            className="h-9 min-w-56 rounded-md border border-input bg-background px-3 text-sm"
                        >
                            {warehouses.map((warehouse) => (
                                <option key={warehouse.id} value={warehouse.id}>
                                    {warehouse.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="relative min-w-0 flex-1">
                        <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Filtrar en la página por producto o modelo"
                            className="pl-8"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="flex min-h-40 items-center justify-center">
                        <Spinner />
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-md border">
                        <Table>
                            <TableHeader className="bg-muted/40">
                                <TableRow>
                                    <TableHead>Producto</TableHead>
                                    <TableHead>Modelo</TableHead>
                                    <TableHead className="text-right">Stock</TableHead>
                                    <TableHead className="text-right">Costo promedio</TableHead>
                                    <TableHead className="text-right">Stock mínimo</TableHead>
                                    <TableHead>Actualizado</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredRows.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                            No hay registros de stock para este almacén.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredRows.map((row) => (
                                        <TableRow key={row.id}>
                                            <TableCell className="font-medium">
                                                {row.products?.name ?? "Producto"}
                                            </TableCell>
                                            <TableCell>{row.products?.model ?? "—"}</TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {formatNumber(row.quantity)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {formatCurrency(row.avg_cost)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {row.min_stock ? formatNumber(row.min_stock) : "—"}
                                            </TableCell>
                                            <TableCell>
                                                {new Intl.DateTimeFormat("es-PE", {
                                                    dateStyle: "short",
                                                    timeStyle: "short",
                                                }).format(new Date(row.updated_at))}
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
                    <button
                        type="button"
                        className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-40"
                        disabled={page <= 1}
                        onClick={() => setPage((value) => value - 1)}
                    >
                        Anterior
                    </button>
                    <button
                        type="button"
                        className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-40"
                        disabled={page >= (meta?.totalPages ?? 1)}
                        onClick={() => setPage((value) => value + 1)}
                    >
                        Siguiente
                    </button>
                </div>
            </SectionCard>
        </div>
    );
}
