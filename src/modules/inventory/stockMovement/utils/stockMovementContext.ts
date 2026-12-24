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
    id: string;
    warehouseId: string;
    warehouseName: string;
    /** Empresa dueña real del almacén, usada tal cual al consultar el stock. */
    companyId: string;
    companyName: string;
}

/** `GET /warehouses` incluye la relación `companies` de cada almacén. */
type WarehouseWithCompanies = Warehouse & { companies?: Company[] };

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
 * Resuelve la empresa dueña de un almacén a partir de la relación registrada:
 * `warehouse.company_id`, la relación `companies` incluida por `/warehouses`, o
 * `companies.warehouse_id`. Nunca se sustituye por la empresa de la sesión.
 */
function resolveWarehouseCompany(
    warehouse: Warehouse,
    companies: Company[]
): Company | null {
    if (warehouse.company_id) {
        const direct = companies.find(
            (candidate) =>
                candidate.id === warehouse.company_id && candidate.is_active
        );
        if (direct) return direct;
    }

    const embedded = (warehouse as WarehouseWithCompanies).companies ?? [];
    for (const candidate of embedded) {
        const active = companies.find((item) => item.id === candidate.id);
        if (active?.is_active) return active;
    }

    return (
        companies.find(
            (candidate) =>
                candidate.is_active &&
                (candidate.warehouse_id === warehouse.id ||
                    candidate.warehouse?.id === warehouse.id)
        ) ?? null
    );
}

/**
 * Lista todos los almacenes activos registrados como origen, sin exigir selector
 * de empresa ni relación usuario-empresa. El único almacén excluido es el
 * destino fijo de la sesión. `companyId` es la empresa dueña resuelta del
 * almacén y se usa tal cual al consultar el stock (nunca el de la sesión).
 */
export function getSourceOptions(
    companies: Company[],
    warehouses: Warehouse[],
    context: TransferContext
): SourceOption[] {

    const warehousesOptions = companies
        .filter((company) => company?.id !== context?.companyId && company?.is_active)
        .map((company) => {
            return {
                warehouseId: company?.warehouse_id ?? '',
                warehouseName: company?.warehouse?.name ?? "Sin almacén asignado",
                companyId: company?.id,
                companyName: company?.name,
                id: `${company?.id}-${company?.warehouse_id}`,
            };
        });
    console.log("getSourceOptions", warehousesOptions);
    return warehousesOptions;
}

export function getCompanyName(
    companyId: string | null | undefined,
    companies: Company[]
): string {
    if (!companyId) return "—";

    const company = companies.find((candidate) => candidate.id === companyId);
    return company?.trade_name || company?.name || companyId;
}
