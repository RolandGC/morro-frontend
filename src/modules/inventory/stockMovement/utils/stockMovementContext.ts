import type { Company } from "@/modules/core/companies/types/company.type";
import type { Warehouse } from "@/modules/core/warehouses/types/warehouse.types";
import { getAuthToken } from "@/modules/auth/helpers";
import {
    getSelectedCompany,
    getSelectedWarehouseId,
} from "@/modules/reports/utils/company";

/**
 * Contexto de trabajo activo: empresa del JWT en cookie y su almacén asignado.
 * Es el destino fijo de las transferencias: el usuario siempre recibe los
 * productos en su almacén actual.
 */
export interface TransferContext {
    companyId: string;
    companyName: string;
    warehouseId: string;
    warehouseName: string;
}

export interface SourceOption {
    warehouseId: string;
    warehouseName: string;
    companyId: string;
    companyName: string;
}

/** Lee `company_id` del JWT guardado en la cookie `access_token`. */
export function getSessionCompanyId(): string | null {
    if (typeof document === "undefined") return null;

    const token = getAuthToken();
    if (!token) return null;

    try {
        const part = token.split(".")[1];
        if (!part) return null;

        const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
        const json = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
        const payload = JSON.parse(json) as { company_id?: string | null };

        return payload.company_id ?? null;
    } catch {
        return null;
    }
}

function isWarehouseOfCompany(
    warehouse: Warehouse,
    company: Company
): boolean {
    return (
        warehouse.company_id === company.id ||
        company.warehouse_id === warehouse.id ||
        company.warehouse?.id === warehouse.id
    );
}

/**
 * Resuelve automáticamente el destino (empresa y almacén activos) a partir del
 * contexto de sesión (cookie `access_token` + `selected_company` guardado al
 * seleccionar empresa) y verifica que el almacén pertenezca a esa empresa.
 */
export function getTransferContext(
    companies: Company[],
    warehouses: Warehouse[]
): TransferContext | null {
    if (typeof window === "undefined") return null;

    const sessionCompanyId = getSessionCompanyId();
    const selectedCompany = getSelectedCompany();
    const companyId = sessionCompanyId ?? selectedCompany?.id ?? null;

    if (!companyId) return null;
    if (
        sessionCompanyId &&
        selectedCompany?.id &&
        sessionCompanyId !== selectedCompany.id
    ) {
        // La cookie y el contexto local apuntan a empresas distintas.
        return null;
    }

    const company = companies.find((candidate) => candidate.id === companyId);
    if (!company || !company.is_active) return null;

    const storedWarehouseId = getSelectedWarehouseId();
    const warehouseCandidates = [
        storedWarehouseId,
        company.warehouse_id,
        company.warehouse?.id,
    ].filter((id): id is string => Boolean(id));

    for (const warehouseId of warehouseCandidates) {
        const warehouse = warehouses.find(
            (candidate) => candidate.id === warehouseId && candidate.is_active
        );
        if (warehouse && isWarehouseOfCompany(warehouse, company)) {
            return {
                companyId: company.id,
                companyName: company.trade_name || company.name,
                warehouseId: warehouse.id,
                warehouseName: warehouse.name,
            };
        }
    }

    return null;
}

/**
 * Solo ofrece almacenes de origen que pertenecen a empresas activas distintas
 * a la empresa de la sesión (destino). En esta BD `warehouses.company_id` es
 * null y la relación se resuelve por `companies.warehouse_id`, por lo que se
 * combinan ambas relaciones para no mostrar almacenes de la propia empresa.
 */
export function getSourceOptions(
    companies: Company[],
    warehouses: Warehouse[],
    context: TransferContext
): SourceOption[] {
    const options = new Map<string, SourceOption>();

    for (const company of companies) {
        if (!company.is_active || company.id === context.companyId) continue;

        const candidateIds = new Set<string>();
        if (company.warehouse_id) candidateIds.add(company.warehouse_id);
        if (company.warehouse?.id) candidateIds.add(company.warehouse.id);
        warehouses
            .filter((warehouse) => warehouse.company_id === company.id)
            .forEach((warehouse) => candidateIds.add(warehouse.id));

        for (const warehouseId of candidateIds) {
            if (warehouseId === context.warehouseId) continue;

            const warehouse = warehouses.find(
                (candidate) =>
                    candidate.id === warehouseId && candidate.is_active
            );
            if (!warehouse) continue;
            if (warehouse.company_id && warehouse.company_id !== company.id) {
                continue;
            }

            // No puede ser origen un almacén asignado a la empresa de destino.
            const belongsToDestination = companies.some(
                (destinationCompany) =>
                    destinationCompany.id === context.companyId &&
                    isWarehouseOfCompany(warehouse, destinationCompany)
            );
            if (belongsToDestination) continue;

            options.set(warehouse.id, {
                warehouseId: warehouse.id,
                warehouseName: warehouse.name,
                companyId: company.id,
                companyName: company.trade_name || company.name,
            });
        }
    }

    return [...options.values()];
}

export function getCompanyName(
    companyId: string | null | undefined,
    companies: Company[]
): string {
    if (!companyId) return "—";

    const company = companies.find((candidate) => candidate.id === companyId);
    return company?.trade_name || company?.name || companyId;
}
