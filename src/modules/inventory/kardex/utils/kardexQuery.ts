import type { KardexQueryParams } from "../types/kardex.types";

/**
 * La API fija `America/Lima` y aplica `new Date(date_to)` directamente. Si se
 * enviara solo `YYYY-MM-DD`, el corte quedaría en medianoche UTC y se
 * perderían los movimientos del resto del día. Se envían los extremos del día
 * con la zona horaria de la API para que "Desde/Hasta" sea inclusivo.
 */
const LIMA_OFFSET = "-05:00";

export function toKardexQuery(filter: KardexQueryParams): KardexQueryParams {
    return {
        ...filter,
        date_from: filter.date_from
            ? `${filter.date_from}T00:00:00.000${LIMA_OFFSET}`
            : undefined,
        date_to: filter.date_to
            ? `${filter.date_to}T23:59:59.999${LIMA_OFFSET}`
            : undefined,
    };
}
