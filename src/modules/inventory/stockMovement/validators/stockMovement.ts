import { z } from "zod";

/**
 * Espejo de CreateStockMovementDto. El almacén de destino (empresa y almacén
 * activos de la sesión) se toma automáticamente del contexto, por lo que el
 * formulario solo solicita el almacén de origen (cualquiera registrado), notas e
 * ítems.
 */
const stockMovementItemSchema = z.object({
    product_id: z.string().uuid("Debe seleccionar un producto válido"),
    product_unit_id: z.string().uuid("Debe seleccionar una unidad válida"),
    quantity: z
        .number({ error: "La cantidad debe ser un número" })
        .finite("La cantidad debe ser un número válido")
        .min(0.01, "La cantidad debe ser mayor o igual a 0.01"),
});

export const stockMovementSchema = z.object({
    source_warehouse_id: z
        .string()
        .uuid("Debe seleccionar un almacén de origen"),
    notes: z
        .string()
        .trim()
        .max(500, "Las notas no pueden superar los 500 caracteres")
        .optional(),
    items: z
        .array(stockMovementItemSchema)
        .min(1, "Debe agregar al menos un producto"),
});

export type StockMovementForm = z.infer<typeof stockMovementSchema>;
