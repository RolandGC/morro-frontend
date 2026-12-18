"use client";

import { useMemo, useState } from "react";
import {
    ColumnDef,
    ColumnFiltersState,
    SortingState,
    VisibilityState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from "@tanstack/react-table";
import { ClipboardList, RotateCcw } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import SearchableSelector, {
    SearchableOption,
} from "@/components/SearchableSelector";
import SimpleSelector from "@/components/SimpleSelector";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { movement_type } from "@/types/types";

import { MOVEMENT_TYPE_LABELS } from "../constants/kardex.constants";
import type { KardexEntry, KardexQueryParams } from "../types/kardex.types";

interface KardexDataTableProps {
    columns: ColumnDef<KardexEntry, unknown>[];
    data: KardexEntry[];
    filter: KardexQueryParams;
    handleFilter: <K extends keyof KardexQueryParams>(
        key: K,
        value: KardexQueryParams[K]
    ) => void;
    totalPages: number;
    totalRecords: number;
    warehouseOptions: SearchableOption[];
    productOptions: SearchableOption[];
    onSearchProducts: (term: string) => Promise<SearchableOption[]>;
    onResolveProduct: (id: string) => Promise<SearchableOption | null>;
    isFiltering?: boolean;
}

const ALL = "all";

export function KardexDataTable({
    columns,
    data,
    filter,
    handleFilter,
    totalPages,
    totalRecords,
    warehouseOptions,
    productOptions,
    onSearchProducts,
    onResolveProduct,
    isFiltering = false,
}: KardexDataTableProps) {
    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
        {}
    );
    const [rowSelection, setRowSelection] = useState({});

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        onSortingChange: setSorting,
        getSortedRowModel: getSortedRowModel(),
        onColumnFiltersChange: setColumnFilters,
        getFilteredRowModel: getFilteredRowModel(),
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        state: {
            sorting,
            columnFilters,
            columnVisibility,
            rowSelection,
        },
    });

    const productSelectorOptions = useMemo(
        () => [
            { id: ALL, name: "Todos los productos" },
            ...productOptions,
        ],
        [productOptions]
    );

    const movementOptions = useMemo(
        () => [
            { id: ALL, name: "Todos los tipos" },
            ...Object.values(movement_type).map((type) => ({
                id: type,
                name: MOVEMENT_TYPE_LABELS[type],
            })),
        ],
        []
    );

    const clearFilters = () => {
        handleFilter("warehouse_id", undefined);
        handleFilter("product_id", undefined);
        handleFilter("movement_type", undefined);
        handleFilter("date_from", undefined);
        handleFilter("date_to", undefined);
        handleFilter("page", 1);
    };

    const hasFilters = Boolean(
        filter.warehouse_id ||
            filter.product_id ||
            filter.movement_type ||
            filter.date_from ||
            filter.date_to
    );

    return (
        <div>
            <div className="flex flex-col gap-3 py-4 xl:flex-row xl:items-end xl:justify-between">
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <SimpleSelector
                        label="Almacén"
                        options={[
                            { id: ALL, name: "Todos los almacenes" },
                            ...warehouseOptions,
                        ]}
                        value={filter.warehouse_id ?? ALL}
                        onSelect={(id) =>
                            handleFilter(
                                "warehouse_id",
                                id === ALL ? undefined : id
                            )
                        }
                    />

                    <SearchableSelector
                        label="Producto"
                        value={filter.product_id ?? ALL}
                        initialOptions={productSelectorOptions}
                        onSelect={(id) =>
                            handleFilter(
                                "product_id",
                                id === ALL ? undefined : id
                            )
                        }
                        onSearch={onSearchProducts}
                        onResolveValue={onResolveProduct}
                    />

                    <SimpleSelector
                        label="Tipo de movimiento"
                        options={movementOptions}
                        value={filter.movement_type ?? ALL}
                        onSelect={(id) =>
                            handleFilter(
                                "movement_type",
                                id === ALL ? undefined : (id as movement_type)
                            )
                        }
                    />

                    <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1">
                            <label htmlFor="kardex_date_from" className="text-sm">
                                Desde
                            </label>
                            <Input
                                id="kardex_date_from"
                                type="date"
                                value={filter.date_from ?? ""}
                                onChange={(event) =>
                                    handleFilter(
                                        "date_from",
                                        event.target.value || undefined
                                    )
                                }
                            />
                        </div>

                        <div className="flex flex-col gap-1">
                            <label htmlFor="kardex_date_to" className="text-sm">
                                Hasta
                            </label>
                            <Input
                                id="kardex_date_to"
                                type="date"
                                value={filter.date_to ?? ""}
                                onChange={(event) =>
                                    handleFilter(
                                        "date_to",
                                        event.target.value || undefined
                                    )
                                }
                            />
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {hasFilters && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={clearFilters}
                        >
                            <RotateCcw className="mr-1.5 size-3.5" />
                            Limpiar
                        </Button>
                    )}

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm">
                                Columnas
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            {table
                                .getAllColumns()
                                .filter((column) => column.getCanHide())
                                .map((column) => (
                                    <DropdownMenuCheckboxItem
                                        key={column.id}
                                        className="capitalize"
                                        checked={column.getIsVisible()}
                                        onCheckedChange={(value) =>
                                            column.toggleVisibility(!!value)
                                        }
                                    >
                                        {column.id}
                                    </DropdownMenuCheckboxItem>
                                ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            {isFiltering && (
                <p className="mb-2 text-xs text-muted-foreground">
                    Actualizando resultados...
                </p>
            )}

            <div className="overflow-hidden rounded-md border">
                <Table>
                    <TableHeader className="bg-muted/40">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => (
                                    <TableHead
                                        key={header.id}
                                        className="font-bold"
                                    >
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(
                                                  header.column.columnDef.header,
                                                  header.getContext()
                                              )}
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={row.getIsSelected() && "selected"}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext()
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length}
                                    className="h-24 text-center"
                                >
                                    <EmptyState
                                        compact
                                        icon={ClipboardList}
                                        title="No hay movimientos registrados"
                                        description="Ajusta los filtros para consultar otro periodo."
                                    />
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="flex flex-col items-center justify-end gap-2 py-4 sm:flex-row">
                <span className="mr-2 text-sm text-muted-foreground">
                    Total: {totalRecords.toLocaleString("es-PE")} registros
                </span>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                        handleFilter("page", (filter.page ?? 1) - 1)
                    }
                    disabled={(filter.page ?? 1) <= 1}
                >
                    Anterior
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                        handleFilter("page", (filter.page ?? 1) + 1)
                    }
                    disabled={(filter.page ?? 1) >= totalPages}
                >
                    Siguiente
                </Button>
            </div>
        </div>
    );
}
