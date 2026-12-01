import { z } from "zod";
import { regime } from "@/types/types";

/* export const productSchema = z.object({
    name: z.string().min(2, "Debe ingresar al menos 2 caracteres"),
    model: z.string().min(3, "Debe ingresar al menos 2 caracteres"),
    unit_base: z.string().min(1, "El campo es requerido"),
    regime: z.nativeEnum(regime),
    has_igv: z.boolean(),
    track_stock: z.boolean(),
    category_id: z.string().min(1, "Debe seleccionar una categoría"),
    brand_id: z.string().min(1, "Debe seleccionar una marca"),
}); */

const initialUnitSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "El nombre de la unidad es obligatorio")
        .max(50, "El nombre de la unidad no puede superar los 50 caracteres"),

    barcode: z
        .string()
        .trim()
        .max(50, "El código de barras no puede superar los 50 caracteres")
        .optional()
        .or(z.literal("")),

    sunat_code: z
        .string()
        .trim()
        .max(10, "El código SUNAT no puede superar los 10 caracteres")
        .optional()
        .or(z.literal("")),
});

export const productSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, "Debe ingresar al menos 2 caracteres")
        .max(200, "El nombre no puede superar los 200 caracteres"),

    model: z
        .string()
        .trim()
        .min(2, "Debe ingresar al menos 2 caracteres")
        .max(100, "El modelo no puede superar los 100 caracteres")
        .optional()
        .or(z.literal("")),

    brand_id: z
        .uuid("Debe seleccionar una marca válida"),

    category_id: z
        .uuid("Debe seleccionar una categoría válida"),

    unit_base: z
        .string()
        .trim()
        .min(1, "La unidad base es obligatoria")
        .max(10, "La unidad base no puede superar los 10 caracteres")
        .optional(),
    regime: z.nativeEnum(regime),

    has_igv: z.boolean(),

    track_stock: z.boolean(),

    initial_unit: initialUnitSchema.optional(),
});

export type ProductForm = z.infer<typeof productSchema>;