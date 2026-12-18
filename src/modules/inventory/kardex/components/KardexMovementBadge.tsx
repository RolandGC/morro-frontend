import {
    MOVEMENT_TYPE_LABELS,
    MOVEMENT_TYPE_STYLES,
} from "../constants/kardex.constants";
import type { KardexMovementType } from "../types/kardex.types";

export function KardexMovementBadge({
    type,
}: {
    type: KardexMovementType | null;
}) {
    if (!type) return <span className="text-muted-foreground">—</span>;

    return (
        <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${MOVEMENT_TYPE_STYLES[type]}`}
        >
            {MOVEMENT_TYPE_LABELS[type]}
        </span>
    );
}
