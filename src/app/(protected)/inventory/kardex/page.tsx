"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpenText } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { SectionCard } from "@/components/section-card";
import { Spinner } from "@/components/Spinner";
import type { SearchableOption } from "@/components/SearchableSelector";
import { useProtectedRoute } from "@/hooks/useProtectedRoute";
import { useToast } from "@/hooks/useToast";
import { warehouseService } from "@/modules/core/warehouses/services/warehouse.service";
import type { Warehouse } from "@/modules/core/warehouses/types/warehouse.types";
import { KardexDataTable } from "@/modules/inventory/kardex/components/KardexDataTable";
import KardexDetailModal from "@/modules/inventory/kardex/components/KardexDetailModal";
import { KARDEX_PERMISSIONS } from "@/modules/inventory/kardex/constants/kardex.constants";
import { kardexService } from "@/modules/inventory/kardex/services/kardex.service";
import type {
    KardexEntry,
    KardexQueryParams,
} from "@/modules/inventory/kardex/types/kardex.types";
import { toKardexQuery } from "@/modules/inventory/kardex/utils/kardexQuery";
import { productService } from "@/modules/inventory/products/services/product.service";
import type { Product } from "@/modules/inventory/products/types/produc.type";
import { getSelectedCompanyId } from "@/modules/reports/utils/company";
import type { PaginationMeta } from "@/types/types";

import { getColumns } from "./columns";

export default function KardexPage() {
    const { isLoading: routeLoading } = useProtectedRoute(
        KARDEX_PERMISSIONS.read
    );
    const { notify } = useToast();

    // El backend no deriva la empresa del JWT: hay que enviarla en cada consulta.
    const [companyId] = useState(() => getSelectedCompanyId() ?? undefined);

    const [data, setData] = useState<KardexEntry[]>([]);
    const [pages, setPages] = useState<PaginationMeta | null>(null);
    const [loading, setLoading] = useState(true);
    const [filterLoading, setFilterLoading] = useState(false);
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [products, setProducts] = useState<Product[]>([]);

    const initialLoad = useRef(true);
    // Los filtros pueden cambiar mientras una consulta anterior sigue en
    // vuelo. Solo la respuesta más reciente debe actualizar la tabla.
    const latestRequest = useRef(0);

    const [filter, setFilter] = useState<KardexQueryParams>({
        page: 1,
        limit: 10,
        company_id: companyId,
        warehouse_id: undefined,
        product_id: undefined,
        movement_type: undefined,
        date_from: undefined,
        date_to: undefined,
    });

    const handleFilter = <K extends keyof KardexQueryParams>(
        key: K,
        value: KardexQueryParams[K]
    ) => {
        setFilter((previous) => ({
            ...previous,
            [key]: value,
            ...(key === "page" ? {} : { page: 1 }),
        }));
    };

    const fetchData = useCallback(async () => {
        const requestId = ++latestRequest.current;
        const isStale = () => requestId !== latestRequest.current;
        const isInitial = initialLoad.current;

        if (isInitial) setLoading(true);
        else setFilterLoading(true);

        if (!companyId) {
            setData([]);
            setPages(null);
            initialLoad.current = false;
            setLoading(false);
            setFilterLoading(false);
            return;
        }

        try {
            const response = await kardexService.getAll(
                toKardexQuery({ ...filter, company_id: companyId })
            );

            if (isStale()) return;

            if (response.status !== 200) {
                throw new Error("Respuesta inesperada al listar el kardex");
            }

            setData(response.data.data);
            setPages(response.data.meta);
        } catch (error) {
            if (isStale()) return;
            console.error("Error cargando kardex:", error);
            notify("No se pudo cargar el kardex", "error");
        } finally {
            if (isStale()) return;
            initialLoad.current = false;
            if (isInitial) setLoading(false);
            else setFilterLoading(false);
        }
    }, [companyId, filter, notify]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchData();
        }, 350);

        return () => clearTimeout(timer);
    }, [fetchData]);

    useEffect(() => {
        if (!companyId) return;

        const loadCatalogs = async () => {
            try {
                const [warehouseResponse, productResponse] = await Promise.all([
                    warehouseService.getAll({
                        company_id: companyId,
                        is_active: true,
                        limit: 100,
                    }),
                    productService.getAll({ is_active: true, limit: 100 }),
                ]);

                if (warehouseResponse.status === 200) {
                    setWarehouses(warehouseResponse.data.data);
                }

                if (productResponse.status === 200) {
                    setProducts(
                        productResponse.data.data.map((product) => ({
                            ...product,
                            brand: product.brands?.name,
                        }))
                    );
                }
            } catch (error) {
                console.error("Error cargando catálogos de kardex:", error);
                notify("No se pudieron cargar almacenes y productos", "error");
            }
        };

        void loadCatalogs();
    }, [companyId, notify]);

    const searchProducts = useCallback(
        async (term: string): Promise<SearchableOption[]> => {
            const response = await productService.getAll({
                name: term,
                is_active: true,
                limit: 20,
            });

            return response.data.data.map((product) => ({
                id: product.id,
                name: product.name,
                model: product.model,
                brand: product.brands?.name,
            }));
        },
        []
    );

    const resolveProduct = useCallback(
        async (id: string): Promise<SearchableOption | null> => {
            const response = await productService.getById(id, companyId);

            return {
                id: response.data.id,
                name: response.data.name,
                model: response.data.model,
                brand: response.data.brands?.name,
            };
        },
        [companyId]
    );

    if (loading || routeLoading) {
        return (
            <div className="container mx-auto px-4 py-4">
                <Spinner />
            </div>
        );
    }

    return (
        <div className="container mx-auto space-y-4 px-4 py-6">
            <PageHeader
                title="Kardex"
                description="Historial de entradas, salidas y saldos de inventario de la empresa activa."
                icon={BookOpenText}
            />

            <SectionCard
                title="Movimientos registrados"
                description="Las cantidades se muestran en unidad base; el saldo es el registrado en cada movimiento."
                badge={
                    filterLoading ? (
                        <span className="text-xs text-muted-foreground">
                            Actualizando...
                        </span>
                    ) : null
                }
            >
                {!companyId ? (
                    <EmptyState
                        compact
                        icon={BookOpenText}
                        title="Seleccione una empresa"
                        description="Debe haber una empresa activa para consultar su kardex."
                        className="m-4"
                    />
                ) : (
                    <KardexDataTable
                        columns={getColumns()}
                        data={data}
                        filter={filter}
                        handleFilter={handleFilter}
                        totalPages={pages?.totalPages ?? 1}
                        totalRecords={pages?.total ?? 0}
                        warehouseOptions={warehouses.map((warehouse) => ({
                            id: warehouse.id,
                            name: warehouse.name,
                        }))}
                        productOptions={products.map((product) => ({
                            id: product.id,
                            name: product.name,
                            brand: product.brand,
                            model: product.model,
                        }))}
                        onSearchProducts={searchProducts}
                        onResolveProduct={resolveProduct}
                        isFiltering={filterLoading}
                    />
                )}
            </SectionCard>

            <KardexDetailModal />
        </div>
    );
}
