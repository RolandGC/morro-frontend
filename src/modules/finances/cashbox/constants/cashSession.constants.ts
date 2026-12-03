/** Permisos que el backend original exige realmente para cada acción. */
export const CASH_SESSION_PERMISSIONS = {
    read: "cash-sessions.read",
    open: "cash-sessions.open",
    close: "cash-sessions.close",
    export: "cash-sessions.export",
} as const;

/** Texto solicitado por defecto al abrir la caja automáticamente. */
export const CASH_SESSION_DEFAULT_OPEN_NOTES =
    "Apertura de caja automática al iniciar sesión";
