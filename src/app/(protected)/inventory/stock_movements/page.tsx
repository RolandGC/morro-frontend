"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeftRight, Plus } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { RequirePermission } from "@/components/RequirePermission";
import { SectionCard } from "@/components/section-card";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { useProtectedRoute } from "@/hooks/useProtectedRoute";
import { useToast } from "@/hooks/useToast";
import { companyService } from "@/modules/core/companies/services/company.service";
import type { Company } from "@/modules/core/companies/types/company.type";
import { userService } from "@/modules/core/user/services/user.service";
import type { User } from "@/modules/core/user/types/user.types";
import { warehouseService } from "@/modules/core/warehouses/services/warehouse.service";
import type { Warehouse } from "@/modules/core/warehouses/types/warehouse.types";
import {
    getSelectedCompanyId,
} from "@/modules/reports/utils/company";
import StockMovementDetailModal from "@/modules/inventory/stockMovement/components/StockMovementDetailModal";
import StockMovementFormModal from "@/modules/inventory/stockMovement/components/StockMovementFormModal";
import { StockMovementDataTable } from "@/modules/inventory/stockMovement/components/StockMovementDataTable";
import { stockMovementService } from "@/modules/inventory/stockMovement/services/stockMovement.service";
import { useStockMovementStore } from "@/modules/inventory/stockMovement/store/stockMovement.store";
import type {
    StockMovement,
    StockMovementQueryParams,
} from "@/modules/inventory/stockMovement/types/stockMovement.type";
import {
    getSessionCompanyId,
    getSourceOptions,
    getTransferContext,
} from "@/modules/inventory/stockMovement/utils/stockMovementContext";
import type { PaginationMeta } from "@/types/types";

import { getColumns } from "./columns";

export default function StockMovementsPage() {
    const { isLoading: routeLoading } =
        useProtectedRoute("stock-movements.read");
    const { openCreate, refreshVersion } = useStockMovementStore();
    const { notify } = useToast();

    const [sessionCompanyId] = useState(() => getSessionCompanyId());
    const [companyId] = useState(
        () => getSessionCompanyId() ?? getSelectedCompanyId()
    );
    const [data, setData] = useState<StockMovement[]>([]);
    const [pages, setPages] = useState<PaginationMeta | null>(null);
    const [loading, setLoading] = useState(true);
    const [filterLoading, setFilterLoading] = useState(false);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [catalogsLoading, setCatalogsLoading] = useState(true);

    const initialLoad = useRef(true);
    const latestRequest = useRef(0);
    const lastRefreshVersion = useRef(0);

    const [filter, setFilter] = useState<StockMovementQueryParams>({
        page: 1,
        limit: 10,
        company_id: companyId ?? undefined,
    });

    const context = useMemo(
        () => getTransferContext(companies, warehouses),
        [companies, warehouses]
    );

    const sourceOptions = useMemo(
        () => (context ? getSourceOptions(companies, warehouses, context) : []),
        [companies, warehouses, context]
    );

    const handleFilter = <K extends keyof StockMovementQueryParams>(
        key: K,
        value: StockMovementQueryParams[K]
    ) => {
        setFilter((previous) => ({
            ...previous,
            [key]: value,
            ...(key === "page" ? {} : { page: 1 }),
        }));
    };

    const fetchData = useCallback(async () => {
        const isInitial = initialLoad.current;
        const requestId = ++latestRequest.current;

        if (isInitial) setLoading(true);
        else setFilterLoading(true);

        try {
            const response = await stockMovementService.getAll({
                ...filter,
                company_id: companyId ?? undefined,
            });

            if (response.status !== 200) {
                throw new Error("Respuesta inesperada al listar transferencias");
            }

            if (requestId !== latestRequest.current) return;

            setData(response.data.data);
            setPages(response.data.meta);
        } catch (error) {
            console.error("Error cargando transferencias de stock:", error);
            if (requestId === latestRequest.current) {
                notify("No se pudieron cargar las transferencias de stock", "error");
            }
        } finally {
            if (requestId === latestRequest.current) {
                initialLoad.current = false;
                if (isInitial) setLoading(false);
                else setFilterLoading(false);
            }
        }
    }, [filter, companyId, notify]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchData();
        }, 350);

        return () => clearTimeout(timer);
    }, [fetchData]);

    useEffect(() => {
        if (refreshVersion === lastRefreshVersion.current) return;

        lastRefreshVersion.current = refreshVersion;
        void fetchData();
    }, [refreshVersion, fetchData]);

    useEffect(() => {
        const loadCatalogs = async () => {
            const [companyResult, warehouseResult, userResult] =
                await Promise.allSettled([
                    companyService.getAllCompanies({
                        is_active: true,
                        limit: 100,
                    }),
                    warehouseService.getAll({ is_active: true, limit: 100 }),
                    userService.getAll({ is_active: true, limit: 100 }),
                ]);

            if (companyResult.status === "fulfilled") {
                if (companyResult.value.status === 200) {
                    setCompanies(companyResult.value.data.data);
                }
            } else {
                console.error("Error cargando empresas:", companyResult.reason);
                notify("No se pudieron cargar las empresas", "error");
            }

            if (warehouseResult.status === "fulfilled") {
                if (warehouseResult.value.status === 200) {
                    setWarehouses(warehouseResult.value.data.data);
                }
            } else {
                console.error("Error cargando almacenes:", warehouseResult.reason);
                notify("No se pudieron cargar los almacenes", "error");
            }

            if (userResult.status === "fulfilled") {
                if (userResult.value.status === 200) {
                    setUsers(userResult.value.data.data);
                }
            } else {
                // El listado y el detalle muestran el UUID como respaldo.
                console.warn(
                    "No se pudo cargar el catálogo de usuarios:",
                    userResult.reason
                );
            }

            setCatalogsLoading(false);
        };

        void loadCatalogs();
    }, [notify]);

    if (loading || routeLoading || catalogsLoading) {
        return (
            <div className="container mx-auto px-4 py-4">
                <Spinner />
            </div>
        );
    }

    const canCreate = Boolean(context && sourceOptions.length > 0);

    return (
        <div className="container mx-auto space-y-4 px-4 py-6">
            <PageHeader
                title="Transferencias de stock"
                description="Recibe productos en tu almacén activo desde almacenes de otras empresas, sin generar documentos de venta, notas de pedido ni comprobantes de pago."
                icon={ArrowLeftRight}
                actions={
                    <RequirePermission permission="stock-movements.create">
                        <Button
                            onClick={openCreate}
                            disabled={!canCreate}
                            title={
                                canCreate
                                    ? undefined
                                    : !context
                                      ? "No se pudo resolver la empresa y el almacén de destino de la sesión"
                                      : "No hay almacenes de otras empresas como origen"
                            }
                        >
                            <Plus className="mr-1.5 size-4" />
                            Nueva transferencia
                        </Button>
                    </RequirePermission>
                }
            />

            {!context && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <p>
                        No se pudo determinar el almacén de destino a partir de
                        la empresa activa de la sesión
                        {sessionCompanyId ? ` (${sessionCompanyId})` : ""}.
                        Selecciona una empresa activa con almacén asignado para
                        recibir transferencias.
                    </p>
                </div>
            )}

            {context && sourceOptions.length === 0 && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <p>
                        No hay almacenes activos de otras empresas disponibles
                        como origen para recibir productos en {context.companyName}.
                    </p>
                </div>
            )}

            <SectionCard
                title="Traspasos registrados"
                description="Un traspaso queda pendiente y no afecta el stock hasta que se confirma."
                badge={
                    filterLoading ? (
                        <span className="text-xs text-muted-foreground">
                            Actualizando...
                        </span>
                    ) : null
                }
            >
                <StockMovementDataTable
                    columns={getColumns({
                        users,
                        companies,
                        context,
                        sourceOptions,
                    })}
                    data={data}
                    filter={filter}
                    handleFilter={handleFilter}
                    totalPages={pages?.totalPages ?? 1}
                    totalRecords={pages?.total ?? 0}
                    warehouseOptions={warehouses.map((warehouse) => ({
                        id: warehouse.id,
                        name: warehouse.name,
                    }))}
                    isFiltering={filterLoading}
                />
            </SectionCard>

            <StockMovementFormModal
                context={context}
                sourceOptions={sourceOptions}
            />
            <StockMovementDetailModal users={users} companies={companies} />
        </div>
    );
}
