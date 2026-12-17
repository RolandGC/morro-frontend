"use client"
import * as React from "react"
import {
    ColumnDef,
    ColumnFiltersState,
    SortingState,
    VisibilityState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getSortedRowModel,
    useReactTable,
} from "@tanstack/react-table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from "@/components/ui/table"
import { useEffect, useState } from "react"
import { SaleQueryParams } from "../types/sale.types"
import { sale_status } from "@/types/types"
import InputSearch from "@/components/InputSearch"
import { Customer } from "../../customers/types/customer.type"
import { customerService } from "../../customers/services/customer.service"
import type { Sale } from "../types/sale.types"
import SaleDetailModal from "./SaleDetailModal"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface DataTableProps<TData, TValue> {
    columns: ColumnDef<TData, TValue>[]
    data: TData[]
    filter: SaleQueryParams
    handleFilter: <K extends keyof SaleQueryParams>(
        key: K,
        value: SaleQueryParams[K]
    ) => void;
    totalPages: number;
    totalRecords: number;
}

type PageItem = number | "ellipsis-start" | "ellipsis-end";

function getPageItems(currentPage: number, totalPages: number): PageItem[] {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const visiblePages = [...new Set([
        1,
        2,
        currentPage,
        totalPages - 1,
        totalPages,
    ])].sort((left, right) => left - right);

    return visiblePages.reduce<PageItem[]>((items, page, index) => {
        const previousPage = visiblePages[index - 1];

        if (previousPage !== undefined && page - previousPage > 1) {
            items.push(index === 1 ? "ellipsis-start" : "ellipsis-end");
        }

        items.push(page);
        return items;
    }, []);
}

export function SaleDataTable<TData, TValue>({
    columns,
    data,
    filter,
    handleFilter,
    totalPages,
    totalRecords
}: DataTableProps<TData, TValue>) {
    const [sorting, setSorting] = React.useState<SortingState>([])
    const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
        []
    )
    const [columnVisibility, setColumnVisibility] =
        React.useState<VisibilityState>({})

    const [rowSelection, setRowSelection] = React.useState({})
    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        onSortingChange: setSorting,
        getSortedRowModel: getSortedRowModel(),
        onColumnFiltersChange: setColumnFilters,
        getFilteredRowModel: getFilteredRowModel(),
        manualPagination: true,
        pageCount: totalPages,
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        state: {
            sorting,
            columnFilters,
            columnVisibility,
            rowSelection,
        },
    })
    const [customerResults, setCustomerResults] = useState<Customer[]>([]);
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
    const [customerSearch, setCustomerSearch] = useState("")
    const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null)
    const currentPage = filter.page ?? 1;
    const pageCount = Math.max(totalPages, 1);
    const pageItems = getPageItems(currentPage, pageCount);

    const fetchCustomers = async () => {
        try {

            const response = await customerService.getAll({is_active: true});

            if (response.status === 200) {
                setCustomerResults(response.data.data);
            } else {
                console.error(
                    "Error fetching Customers:",
                    response.statusText
                );
            }
        } catch (error) {
            console.error("Error fetching Customers:", error);
        } finally {
        }
    };

    useEffect(() => {
        fetchCustomers();
    }, []);

    const handleClearCustomer = () => {
        setSelectedCustomer(null)

        // Quitamos el customer_id del filtro
        handleFilter("customer_id", "")

        // Volvemos a la primera página
        handleFilter("page", 1)
    }
    return (
        <div>
            <div className="flex items-center py-4">
                {/* <Input
                    placeholder="Filtrar por cliente..."
                    value={filter.customer_id}
                    onChange={(event) => handleFilter("customer_id", event.target.value)}
                    className="max-w-sm"
                /> */}
                <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                        <InputSearch
                            placeholder="Buscar por cliente..."
                            value={customerSearch}
                            results={customerResults
                                .filter((customer) =>
                                    customer.full_name
                                        .toLowerCase()
                                        .includes(customerSearch.toLowerCase())
                                )
                                .map((customer) => ({
                                    id: customer.id,
                                    label: customer.full_name,
                                }))
                            }
                            onChange={(value) => {
                                setCustomerSearch(value)
                            }}
                            onSelect={(customer) => {
                                const selected = customerResults.find(
                                    (result) => result.id === customer.id
                                )

                                if (!selected) return

                                setSelectedCustomer(selected)
                                setCustomerSearch(selected.full_name)

                                handleFilter("customer_id", selected.id)
                                handleFilter("page", 1)
                            }}
                        />
                    </div>

                    <Select
                        value={filter.status ?? "all"}
                        onValueChange={(value) => {
                            handleFilter(
                                "status",
                                value === "all" ? undefined : (value as sale_status)
                            )
                            handleFilter("page", 1)
                        }}
                    >
                        <SelectTrigger className="h-9 w-45 shrink-0">
                            <SelectValue placeholder="Todos los estados" />
                        </SelectTrigger>

                        <SelectContent position="popper" side="bottom" align="start">
                            <SelectItem value="all">Todos los estados</SelectItem>
                            <SelectItem value={sale_status.pending}>Pendiente</SelectItem>
                            <SelectItem value={sale_status.paid}>Pagado</SelectItem>
                            <SelectItem value={sale_status.delivered}>Entregado</SelectItem>
                            <SelectItem value={sale_status.cancellation_pending}>
                                Anulación pendiente
                            </SelectItem>
                            <SelectItem value={sale_status.cancelled}>Anulado</SelectItem>
                        </SelectContent>
                    </Select>

                    {selectedCustomer && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="shrink-0"
                            onClick={() => {
                                setSelectedCustomer(null)
                                setCustomerSearch("")
                                handleFilter("customer_id", undefined)
                                handleFilter("page", 1)
                            }}
                        >
                            Borrar
                        </Button>
                    )}
                </div>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="ml-auto">
                            Columnas
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        {table
                            .getAllColumns()
                            .filter(
                                (column) => column.getCanHide()
                            )
                            .map((column) => {
                                return (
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
                                )
                            })}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            <div className="overflow-hidden rounded-md border">
                <Table>
                    <TableHeader className="bg-white ">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    return (
                                        <TableHead key={header.id} className="bg-gray-100 font-bold">
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(
                                                    header.column.columnDef.header,
                                                    header.getContext()
                                                )}
                                        </TableHead>
                                    )
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={row.getIsSelected() && "selected"}
                                    tabIndex={0}
                                    aria-label="Abrir detalle de venta"
                                    className="cursor-pointer"
                                    onClick={(event) => {
                                        const target = event.target as HTMLElement;
                                        if (target.closest("button, a, input, select, textarea, [role='menuitem'], [data-row-click-ignore]")) return;
                                        setSelectedSaleId((row.original as Sale).id);
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.target !== event.currentTarget) return;
                                        if (event.key === "Enter" || event.key === " ") {
                                            event.preventDefault();
                                            setSelectedSaleId((row.original as Sale).id);
                                        }
                                    }}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={columns.length} className="h-24 text-center">
                                    No hay resultados.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <SaleDetailModal
                saleId={selectedSaleId}
                onOpenChange={(isOpen) => {
                    if (!isOpen) setSelectedSaleId(null)
                }}
            />
            <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                    <span>
                        Total: {totalRecords.toLocaleString("es-PE")} registros
                    </span>
                    <label className="flex items-center gap-2">
                        <span>Por página</span>
                        <select
                            aria-label="Registros por página"
                            className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground"
                            value={filter.limit ?? 10}
                            onChange={(event) => {
                                handleFilter("limit", Number(event.target.value));
                                handleFilter("page", 1);
                            }}
                        >
                            <option value={10}>10</option>
                            <option value={15}>15</option>
                        </select>
                    </label>
                    <span>Página {currentPage} de {pageCount}</span>
                </div>

                <nav aria-label="Paginación de ventas" className="flex items-center gap-1">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleFilter("page", currentPage - 1)}
                        disabled={currentPage <= 1}
                    >
                        Anterior
                    </Button>
                    {pageItems.map((pageItem, index) =>
                        typeof pageItem === "number" ? (
                            <Button
                                key={pageItem}
                                type="button"
                                variant={pageItem === currentPage ? "default" : "outline"}
                                size="icon"
                                aria-label={`Ir a la página ${pageItem}`}
                                aria-current={pageItem === currentPage ? "page" : undefined}
                                onClick={() => handleFilter("page", pageItem)}
                                className="size-9"
                            >
                                {pageItem}
                            </Button>
                        ) : (
                            <span
                                key={`${pageItem}-${index}`}
                                aria-hidden="true"
                                className="px-1 text-muted-foreground"
                            >
                                ...
                            </span>
                        )
                    )}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleFilter("page", currentPage + 1)}
                        disabled={currentPage >= pageCount}
                    >
                        Siguiente
                    </Button>
                </nav>
            </div>
        </div>
    )
}