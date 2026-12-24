import { formatNumber } from "@/lib/format";
import { warehouseStockService } from "@/modules/inventory/warehouseStock/services/warehouseStock.service";

import type { StockMovementItem } from "../types/stockMovement.type";

const quantityOptions: Intl.NumberFormatOptions = {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
};

export interface StockRequirement {
    productId: string;
    /** Cantidad total requerida en unidades base. */
    requiredBase: number;
    /** Factor de la unidad solicitada, para expresar el disponible en esa unidad. */
    factor: number;
    unitName?: string;
    baseUnitName?: string;
}

export interface StockShortage {
    productId: string;
    availableBase: number;
    requiredBase: number;
    message: string;
}

/** Factor positivo de conversión a unidad base (1 si no es válido). */
export function getConversionFactor(
    factor: number | string | null | undefined
): number {
    const value = Number(factor ?? 1);
    return Number.isFinite(value) && value > 0 ? value : 1;
}

/**
 * Consulta existencias reales en `(empresa_origen, almacén_origen, producto)`.
 * El backend separa stock por empresa y almacén, por lo que ambos filtros son
 * obligatorios: `sourceCompanyId` debe ser la empresa dueña del almacén de
 * origen, nunca la empresa activa del destino.
 */
export async function fetchSourceStock(
    sourceCompanyId: string,
    sourceWarehouseId: string,
    productId: string
): Promise<number | null> {
    try {
        const response = await warehouseStockService.getAll({
            company_id: sourceCompanyId,
            warehouse_id: sourceWarehouseId,
            product_id: productId,
            limit: 100,
        });

        if (response.status !== 200) {
            throw new Error("Respuesta inesperada al consultar stock");
        }

        const total = response.data.data.reduce(
            (sum, record) => sum + Number(record.quantity ?? 0),
            0
        );

        return Number.isFinite(total) ? total : 0;
    } catch (error) {
        console.error("Error consultando stock en origen:", error);
        return null;
    }
}

/**
 * Carga todas las existencias de un `(empresa_origen, almacén_origen)` en un
 * mapa `product_id -> cantidad` para mostrar disponibilidad y deshabilitar
 * productos sin stock en el selector.
 */
export async function fetchSourceStockMap(
    sourceCompanyId: string,
    sourceWarehouseId: string
): Promise<Record<string, number> | null> {
    try {
        const map: Record<string, number> = {};
        const limit = 100;
        let page = 1;
        let totalPages = 1;

        do {
            const response = await warehouseStockService.getAll({
                company_id: sourceCompanyId,
                warehouse_id: sourceWarehouseId,
                limit,
                page,
            });

            if (response.status !== 200) {
                throw new Error("Respuesta inesperada al consultar stock");
            }

            for (const record of response.data.data) {
                map[record.product_id] =
                    (map[record.product_id] ?? 0) +
                    Number(record.quantity ?? 0);
            }

            totalPages = response.data.meta.totalPages;
            page += 1;
        } while (page <= totalPages);

        return map;
    } catch (error) {
        console.error("Error consultando stock del almacén de origen:", error);
        return null;
    }
}

function buildStockMessage(
    availableBase: number,
    factor: number,
    unitName?: string,
    baseUnitName?: string
): string {
    const unit = unitName || "unidad";
    const baseUnit = baseUnitName || "unidad base";
    return `Disponible: ${formatNumber(
        availableBase / factor,
        quantityOptions
    )} ${unit} (${formatNumber(availableBase, quantityOptions)} ${baseUnit}).`;
}

/**
 * Revalida stock fresco en origen para una lista de requerimientos.
 * Devuelve los productos sin stock suficiente (o cuya consulta falló) para que
 * el formulario y la confirmación bloqueen la operación.
 */
export async function validateSourceStockAvailability(
    sourceCompanyId: string,
    sourceWarehouseId: string,
    requirements: StockRequirement[]
): Promise<{
    shortages: StockShortage[];
    fetchFailed: boolean;
}> {
    const totals = new Map<
        string,
        { requiredBase: number; factor: number; unitName?: string; baseUnitName?: string }
    >();

    for (const requirement of requirements) {
        const existing = totals.get(requirement.productId) ?? {
            requiredBase: 0,
            factor: requirement.factor,
            unitName: requirement.unitName,
            baseUnitName: requirement.baseUnitName,
        };
        existing.requiredBase += requirement.requiredBase;
        totals.set(requirement.productId, existing);
    }

    const shortages: StockShortage[] = [];
    let fetchFailed = false;

    for (const [productId, requirement] of totals) {
        const availableBase = await fetchSourceStock(
            sourceCompanyId,
            sourceWarehouseId,
            productId
        );

        if (availableBase === null) {
            fetchFailed = true;
            continue;
        }

        if (requirement.requiredBase > availableBase + 1e-6) {
            shortages.push({
                productId,
                availableBase,
                requiredBase: requirement.requiredBase,
                message: `Stock insuficiente en origen. ${buildStockMessage(
                    availableBase,
                    requirement.factor,
                    requirement.unitName,
                    requirement.baseUnitName
                )}`,
            });
        }
    }

    return { shortages, fetchFailed };
}

export function formatAvailableStock(
    availableBase: number,
    factor: number,
    unitName?: string,
    baseUnitName?: string
): string {
    return buildStockMessage(availableBase, factor, unitName, baseUnitName);
}

/** Convierte los ítems del detalle (`GET /:id`) en requerimientos de stock. */
export function getMovementRequirements(
    items: StockMovementItem[]
): StockRequirement[] {
    return items
        .filter((item) => Boolean(item.product_id))
        .map((item) => {
            const factor = getConversionFactor(
                item.product_units?.conversion_factor
            );
            return {
                productId: item.product_id as string,
                factor,
                requiredBase: Number(item.quantity ?? 0) * factor,
                unitName: item.product_units?.name,
                baseUnitName: item.products?.unit_base ?? undefined,
            };
        });
}
