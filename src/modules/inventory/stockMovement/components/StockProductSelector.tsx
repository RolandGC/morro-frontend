"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Loader2, Package, Search, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import { productService } from "@/modules/inventory/products/services/product.service";
import type { Product } from "@/modules/inventory/products/types/produc.type";

import type { SourceOption } from "../utils/stockMovementContext";

interface StockProductSelectorProps {
    source: SourceOption | null;
    /** Existencias reales en `(empresa_origen, almacén_origen)`. */
    stockByProduct: Record<string, number>;
    stockLoading?: boolean;
    stockError?: string | null;
    onRetryStock?: () => void;
    value?: string;
    onSelect: (product: Product) => void;
    onClear?: () => void;
    label?: string;
    placeholder?: string;
    error?: { message?: string };
    disabled?: boolean;
    selectedProduct?: Product;
    inputRef?: (input: HTMLInputElement | null) => void;
}

const stockFormatOptions: Intl.NumberFormatOptions = {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
};

/** Primer código disponible del producto (código de barras o modelo). */
function getProductCode(product: Product): string {
    const barcode = product.product_units?.find((unit) =>
        String(unit.barcode ?? "").trim()
    )?.barcode;

    return String(barcode || product.model || "—").trim();
}

function getProductLabel(product: Product | undefined): string {
    if (!product) return "";
    return [product.name, product.brands?.name, product.model]
        .filter(Boolean)
        .join(" · ");
}

/**
 * Selector independiente de productos para transferencias: busca por nombre,
 * marca, modelo o código de barras y muestra el stock real del almacén de
 * origen seleccionado, deshabilitando los productos sin existencias.
 * No modifica ni sustituye `ProductSelector` de otros módulos.
 */
export default function StockProductSelector({
    source,
    stockByProduct,
    stockLoading = false,
    stockError = null,
    onRetryStock,
    value,
    onSelect,
    onClear,
    label = "Producto",
    placeholder = "Buscar por nombre, marca, modelo o código...",
    error,
    disabled = false,
    selectedProduct,
    inputRef,
}: StockProductSelectorProps) {
    const [query, setQuery] = useState(() =>
        getProductLabel(selectedProduct)
    );
    const [results, setResults] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const [isSelected, setIsSelected] = useState(Boolean(selectedProduct));

    const containerRef = useRef<HTMLDivElement>(null);
    const requestRef = useRef(0);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const handleSelect = useCallback(
        (product: Product) => {
            requestRef.current++;
            setIsSelected(true);

            setQuery(
                [product.name, product.brands?.name, product.model]
                    .filter(Boolean)
                    .join(" - ")
            );

            setResults([]);
            setLoading(false);
            setOpen(false);

            onSelect(product);
        },
        [onSelect]
    );

    const handleClear = () => {
        requestRef.current++;
        setIsSelected(false);

        setQuery("");
        setResults([]);
        setLoading(false);
        setOpen(false);

        onClear?.();
    };

    useEffect(() => {
        const term = query.trim();

        if (!term || isSelected || disabled || !source) {
            return;
        }

        const requestId = ++requestRef.current;
        let active = true;

        const timer = setTimeout(async () => {
            setLoading(true);

            try {
                const [byBarcode, byName] = await Promise.all([
                    productService.getAll({
                        barcode: term,
                        is_active: true,
                        limit: 50,
                    }),
                    productService.getAll({
                        name: term,
                        is_active: true,
                        limit: 50,
                    }),
                ]);

                if (!active || requestRef.current !== requestId) return;

                const barcodeProducts =
                    byBarcode.status === 200 ? byBarcode.data.data : [];
                const nameProducts =
                    byName.status === 200 ? byName.data.data : [];

                // Coincidencia exacta de código de barras: solo si hay stock en origen.
                const exactBarcodeProduct = barcodeProducts.find((product) =>
                    product.product_units?.some(
                        (unit) => String(unit.barcode ?? "").trim() === term
                    )
                );

                if (
                    exactBarcodeProduct &&
                    (stockByProduct[exactBarcodeProduct.id] ?? 0) > 0
                ) {
                    handleSelect(exactBarcodeProduct);
                    return;
                }

                const products = new Map<string, Product>();
                [...nameProducts, ...barcodeProducts].forEach((product) => {
                    products.set(product.id, product);
                });

                setResults([...products.values()]);
                setOpen(true);
            } catch (error) {
                console.error("Error buscando productos:", error);

                if (active) setResults([]);
            } finally {
                if (active && requestRef.current === requestId) {
                    setLoading(false);
                }
            }
        }, 300);

        return () => {
            active = false;
            clearTimeout(timer);
        };
        // `stockByProduct` se consulta al seleccionar para no relanzar búsquedas
        // en cada actualización de stock.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query, isSelected, disabled, source?.warehouseId, source?.companyId, handleSelect]);

    const handleChange = (value: string) => {
        setIsSelected(false);
        setQuery(value);
        setOpen(true);
    };

    const isDisabled = disabled || !source;
    const canShowResults =
        open && !isSelected && !isDisabled && Boolean(query.trim());
    const visibleResults = canShowResults ? results : [];
    const isSearching = canShowResults && loading;

    return (
        <div className="flex flex-col gap-1" ref={containerRef}>
            <label className="text-sm font-medium">{label}</label>

            <div className="relative">
                <div
                    className={cn(
                        "flex h-8 items-center gap-2 rounded-md border bg-background px-3 transition-colors",
                        "focus-within:border-primary",
                        error && "border-red-500",
                        isDisabled && "cursor-not-allowed opacity-50"
                    )}
                >
                    {isSearching || stockLoading ? (
                        <Loader2 className="size-4 animate-spin text-muted-foreground" />
                    ) : (
                        <Search className="size-4 text-muted-foreground" />
                    )}

                    <input
                        ref={inputRef}
                        value={query}
                        disabled={isDisabled}
                        placeholder={
                            source
                                ? placeholder
                                : "Selecciona primero el almacén de origen"
                        }
                        className="h-full w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                        onChange={(event) => handleChange(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") {
                                event.preventDefault();
                            }
                        }}
                        onFocus={() => {
                            if (!isSelected && query.trim()) {
                                setOpen(true);
                            }
                        }}
                    />

                    {query && !isDisabled && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="text-muted-foreground hover:text-foreground"
                            title="Limpiar producto"
                        >
                            <X className="size-4" />
                        </button>
                    )}
                </div>

                {canShowResults && (
                    <div className="absolute left-0 top-full z-50 mt-1 max-h-80 w-full overflow-y-auto rounded-md border bg-popover shadow-lg">
                        {isSearching && visibleResults.length === 0 ? (
                            <div className="flex items-center justify-center gap-2 p-4 text-sm text-muted-foreground">
                                <Loader2 className="size-4 animate-spin" />
                                Buscando productos...
                            </div>
                        ) : visibleResults.length > 0 ? (
                            visibleResults.map((product) => {
                                const available =
                                    stockByProduct[product.id] ?? 0;
                                const noStock = available <= 0;

                                return (
                                    <button
                                        key={product.id}
                                        type="button"
                                        disabled={noStock}
                                        aria-disabled={noStock}
                                        title={
                                            noStock
                                                ? `Sin stock en "${source?.warehouseName}"`
                                                : undefined
                                        }
                                        onClick={() => {
                                            if (!noStock) handleSelect(product);
                                        }}
                                        className={cn(
                                            "flex w-full items-start gap-3 border-b p-3 text-left last:border-0",
                                            noStock
                                                ? "cursor-not-allowed opacity-50"
                                                : "hover:bg-accent"
                                        )}
                                    >
                                        <Package className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium">
                                                {product.name}
                                            </p>

                                            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                                <span>
                                                    Código:{" "}
                                                    {getProductCode(product)}
                                                </span>
                                                {product.brands?.name && (
                                                    <span>
                                                        Marca:{" "}
                                                        {product.brands.name}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 flex-col items-end gap-0.5">
                                            <span
                                                className={cn(
                                                    "text-xs font-medium",
                                                    noStock
                                                        ? "text-red-600"
                                                        : "text-emerald-700"
                                                )}
                                            >
                                                Stock:{" "}
                                                {formatNumber(
                                                    available,
                                                    stockFormatOptions
                                                )}
                                            </span>
                                            <span className="text-[11px] text-muted-foreground">
                                                {source?.warehouseName}
                                            </span>
                                        </div>

                                        {value === product.id && !noStock && (
                                            <Check className="mt-0.5 size-4 text-primary" />
                                        )}
                                    </button>
                                );
                            })
                        ) : stockError ? (
                            <div className="flex flex-col items-center gap-2 p-4 text-center text-sm text-red-600">
                                <span>{stockError}</span>
                                {onRetryStock && (
                                    <button
                                        type="button"
                                        onClick={onRetryStock}
                                        className="text-xs font-medium underline hover:no-underline"
                                    >
                                        Reintentar
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="p-4 text-center text-sm text-muted-foreground">
                                {Object.keys(stockByProduct).length === 0
                                    ? `El almacén "${source?.warehouseName}" no tiene existencias registradas.`
                                    : "No se encontraron productos."}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {stockError && (
                <p className="flex items-center gap-2 px-2 text-[13px] text-red-500">
                    <span>{stockError}</span>
                    {onRetryStock && (
                        <button
                            type="button"
                            onClick={onRetryStock}
                            className="font-medium underline hover:no-underline"
                        >
                            Reintentar
                        </button>
                    )}
                </p>
            )}

            {error?.message && (
                <p className="px-2 text-[13px] text-red-500">
                    {error.message}
                </p>
            )}
        </div>
    );
}
