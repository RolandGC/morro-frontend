import axios from "axios";

import type { User } from "@/modules/core/user/types/user.types";
import { stock_movement_status, transfer_type } from "@/types/types";

export const statusLabels: Record<stock_movement_status, string> = {
    pending: "Pendiente",
    confirmed: "Confirmado",
    cancelled: "Cancelado",
};

export const statusStyles: Record<stock_movement_status, string> = {
    pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
    confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

export const transferTypeLabels: Record<transfer_type, string> = {
    internal: "Interno",
    intercompany: "Intercompañía",
};

export const transferTypeStyles: Record<transfer_type, string> = {
    internal: "bg-sky-50 text-sky-700 ring-sky-600/20",
    intercompany: "bg-violet-50 text-violet-700 ring-violet-600/20",
};

export function StatusBadge({ status }: { status: stock_movement_status }) {
    return (
        <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${statusStyles[status] ?? statusStyles.pending}`}
        >
            {statusLabels[status] ?? status}
        </span>
    );
}

export function TransferTypeBadge({ type }: { type: transfer_type }) {
    return (
        <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${transferTypeStyles[type] ?? transferTypeStyles.internal}`}
        >
            {transferTypeLabels[type] ?? type}
        </span>
    );
}

/** Extrae el mensaje de error devuelto por el backend sin perder el contexto. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
    if (axios.isAxiosError(error)) {
        const message = (
            error.response?.data as { message?: string | string[] } | undefined
        )?.message;

        if (Array.isArray(message) && message.length > 0) {
            return message.join(", ");
        }

        if (typeof message === "string" && message.trim()) {
            return message;
        }
    }

    if (error instanceof Error && error.message) return error.message;

    return fallback;
}

/** El backend devuelve created_by / approved_by como UUID, sin relación users. */
export function getUserName(
    userId: string | null | undefined,
    users: User[]
): string {
    if (!userId) return "—";

    const user = users.find((candidate) => candidate.id === userId);
    if (!user) return userId;

    return (
        [user.name, user.last_name].filter(Boolean).join(" ") || user.email
    );
}
