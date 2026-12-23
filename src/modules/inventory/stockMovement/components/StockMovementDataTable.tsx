"use client";

import * as React from "react";
import {
    type ColumnDef,
    type ColumnFiltersState,
    type SortingState,
    type VisibilityState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from "@tanstack/react-table";
import { ArrowLeftRight, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import SimpleSelector from "@/components/SimpleSelector";
import { stock_movement_status, transfer_type } from "@/types/types";

import type {
    StockMovement,
    StockMovementQueryParams,
} from "../types/stockMovement.type";
import { statusLabels, transferTypeLabels } from "../utils/stockMovement.utils";

interface SelectOption {
    id: string;
    name: string;
}

interface StockMovementDataTableProps {
    columns: ColumnDef<StockMovement, unknown>[];
    data: StockMovement[];
    filter: StockMovementQueryParams;
    handleFilter: <K extends keyof StockMovementQueryParams>(
        key: K,
        value: StockMovementQueryParams[K]
    ) => void;
    totalPages: number;
    totalRecords: number;
    warehouseOptions: SelectOption[];
    isFiltering?: boolean;
}

const ALL = "all";

export function StockMovementDataTable({
    columns,
    data,
    filter,
    handleFilter,
    totalPages,
    totalRecords,
    warehouseOptions,
    isFiltering = false,
}: StockMovementDataTableProps) {
    const [sorting, setSorting] = React.useState<SortingState>([]);
    const [columnFilters, setColumnFilters] =
        React.useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] =
        React.useState<VisibilityState>({});
    const [rowSelection, setRowSelection] = React.useState({});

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

    const clearFilters = () => {
        handleFilter("status", undefined);
        handleFilter("transfer_type", undefined);
        handleFilter("source_warehouse_id", undefined);
        handleFilter("target_warehouse_id", undefined);
        handleFilter("page", 1);
    };

    const hasFilters = Boolean(
        filter.status ||
            filter.transfer_type ||
            filter.source_warehouse_id ||
            filter.target_warehouse_id
    );

    const warehouseSelectOptions: SelectOption[] = [
        { id: ALL, name: "Todos los almacenes" },
        ...warehouseOptions,
    ];

    return (
        <div>
            <div className="flex flex-col gap-3 py-4 xl:flex-row xl:items-end xl:justify-between">
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <SimpleSelector
                        label="Estado"
                        options={[
                            { id: ALL, name: "Todos los estados" },
                            ...Object.values(stock_movement_status).map(
                                (status) => ({
                                    id: status,
                                    name: statusLabels[status],
                                })
                            ),
                        ]}
                        value={filter.status ?? ALL}
                        onSelect={(id) =>
                            handleFilter(
                                "status",
                                id === ALL
                                    ? undefined
                                    : (id as stock_movement_status)
                            )
                        }
                    />

                    <SimpleSelector
                        label="Tipo de traslado"
                        options={[
                            { id: ALL, name: "Todos los tipos" },
                            ...Object.values(transfer_type).map((type) => ({
                                id: type,
                                name: transferTypeLabels[type],
                            })),
                        ]}
                        value={filter.transfer_type ?? ALL}
                        onSelect={(id) =>
                            handleFilter(
                                "transfer_type",
                                id === ALL ? undefined : (id as transfer_type)
                            )
                        }
                    />

                    <SimpleSelector
                        label="Almacén de origen"
                        options={warehouseSelectOptions}
                        value={filter.source_warehouse_id ?? ALL}
                        onSelect={(id) =>
                            handleFilter(
                                "source_warehouse_id",
                                id === ALL ? undefined : id
                            )
                        }
                    />

                    <SimpleSelector
                        label="Almacén de destino"
                        options={warehouseSelectOptions}
                        value={filter.target_warehouse_id ?? ALL}
                        onSelect={(id) =>
                            handleFilter(
                                "target_warehouse_id",
                                id === ALL ? undefined : id
                            )
                        }
                    />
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
                                    data-state={
                                        row.getIsSelected() && "selected"
                                    }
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
                                        icon={ArrowLeftRight}
                                        title="No hay transferencias registradas"
                                        description="Ajusta los filtros o registra un nuevo traspaso entre almacenes."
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
