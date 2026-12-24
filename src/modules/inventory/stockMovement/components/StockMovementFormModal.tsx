"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Info, Plus, Trash2 } from "lucide-react";

import InputText from "@/components/InputText";
import SimpleSelector from "@/components/SimpleSelector";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/empty-state";
import { useToast } from "@/hooks/useToast";
import { formatNumber } from "@/lib/format";
import { confirmAction } from "@/lib/swal";
import { productUnitService } from "@/modules/inventory/products/services/producUnit.service";
import type {
    Product,
    ProductUnit,
} from "@/modules/inventory/products/types/produc.type";

import StockProductSelector from "./StockProductSelector";
import { stockMovementService } from "../services/stockMovement.service";
import { useStockMovementStore } from "../store/stockMovement.store";
import {
    stockMovementSchema,
    type StockMovementForm,
} from "../validators/stockMovement";
import { getApiErrorMessage } from "../utils/stockMovement.utils";
import type {
    SourceOption,
    TransferContext,
} from "../utils/stockMovementContext";
import {
    fetchSourceStock,
    fetchSourceStockMap,
    formatAvailableStock,
    getConversionFactor,
    validateSourceStockAvailability,
    type StockRequirement,
} from "../utils/stockAvailability";

interface StockMovementFormModalProps {
    context: TransferContext | null;
    sourceOptions: SourceOption[];
}

const emptyForm: StockMovementForm = {
    source_warehouse_id: "",
    notes: "",
    items: [],
};

const quantityOptions: Intl.NumberFormatOptions = {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
};

function StockMovementForm({
    context,
    sourceOptions,
    onClose,
}: StockMovementFormModalProps & { onClose: () => void }) {
    const { triggerRefresh } = useStockMovementStore();
    const { notify } = useToast();

    const [unitsByProduct, setUnitsByProduct] = useState<
        Record<string, ProductUnit[]>
    >({});
    const [baseUnitByProduct, setBaseUnitByProduct] = useState<
        Record<string, string>
    >({});
    const [sourceStockByProduct, setSourceStockByProduct] = useState<
        Record<string, number>
    >({});
    const [sourceStockLoading, setSourceStockLoading] = useState(false);
    const [stockError, setStockError] = useState<string | null>(null);
    const [selectedSourceKey, setSelectedSourceKey] = useState("");
    const [rowStockErrors, setRowStockErrors] = useState<
        Record<string, string>
    >({});

    const unitRequestRef = useRef<Record<string, number>>({});
    const productRequestRef = useRef<Record<string, number>>({});
    const sourceEpochRef = useRef(0);
    const productInputRefs = useRef<Record<string, HTMLInputElement | null>>(
        {}
    );
    const focusNewProductRef = useRef(false);
    const closeConfirmationRef = useRef(false);

    const {
        register,
        handleSubmit,
        control,
        setValue,
        getValues,
        clearErrors,
        formState: { errors, isSubmitting },
    } = useForm<StockMovementForm>({
        resolver: zodResolver(stockMovementSchema),
        defaultValues: emptyForm,
    });

    const { fields, append, remove, replace } = useFieldArray({
        control,
        name: "items",
    });

    useEffect(() => {
        console.log("selec", fields)
    },[fields]);
    
    const watchedItems = useWatch({ control, name: "items" }) ?? [];
    const selectedSource = sourceOptions.find(
        (option) => option.id === selectedSourceKey
    );
    const sourceCompanyMissing = Boolean(selectedSource && !selectedSource.companyId);

    /** Carga el stock completo del `(empresa_origen, almacén_origen)` seleccionado. */
    const loadSourceStock = useCallback(
        async (source: SourceOption) => {
            if (!source.companyId) {
                const message = `No se pudo determinar la empresa dueña del almacén "${source.warehouseName}". No se puede consultar su stock.`;
                setStockError(message);
                setSourceStockByProduct({});
                notify(message, "error");
                return;
            }

            const epoch = ++sourceEpochRef.current;
            setSourceStockLoading(true);
            setStockError(null);

            try {
                const map = await fetchSourceStockMap(
                    source.companyId,
                    source.warehouseId
                );

                if (epoch !== sourceEpochRef.current) return;

                if (map === null) {
                    const message = `No se pudo consultar el stock en "${source.warehouseName}" (${source.companyName}). Intente nuevamente.`;
                    setStockError(message);
                    setSourceStockByProduct({});
                    notify(message, "error");
                    return;
                }

                setSourceStockByProduct(map);
            } finally {
                if (epoch === sourceEpochRef.current) {
                    setSourceStockLoading(false);
                }
            }
        },
        [notify]
    );

    /** Consulta stock fresco de un producto en el origen seleccionado. */
    const loadProductStock = useCallback(
        async (
            productId: string,
            source: SourceOption
        ): Promise<number | null> => {
            const epoch = sourceEpochRef.current;
            const request = (productRequestRef.current[productId] ?? 0) + 1;
            productRequestRef.current[productId] = request;

            const total = await fetchSourceStock(
                source.companyId,
                source.warehouseId,
                productId
            );

            if (total === null) {
                notify(
                    `No se pudo validar el stock en "${source.warehouseName}"`,
                    "error"
                );
                return null;
            }

            if (
                epoch === sourceEpochRef.current &&
                productRequestRef.current[productId] === request
            ) {
                setSourceStockByProduct((previous) => ({
                    ...previous,
                    [productId]: total,
                }));
            }

            return total;
        },
        [notify]
    );

    /** Invalida stock, unidades y productos seleccionados de un origen anterior. */
    const clearOriginState = () => {
        sourceEpochRef.current += 1;
        replace([]);
        setUnitsByProduct({});
        setBaseUnitByProduct({});
        setSourceStockByProduct({});
        setStockError(null);
        setRowStockErrors({});
        clearErrors(["source_warehouse_id", "items"]);
    };

    /** Al cambiar el origen se invalida y recarga el stock de su par exacto. */
    const handleSourceWarehouseChange = (
        onChange: (id: string) => void,
        sourceKey: string
    ) => {
        const source = sourceOptions.find((option) => option.id === sourceKey);
        clearOriginState();
        setSelectedSourceKey(sourceKey);

        if (source) {
            onChange(source.warehouseId);
            void loadSourceStock(source);
        }
    };

    useEffect(() => {
        if (!focusNewProductRef.current || fields.length === 0) return;

        focusNewProductRef.current = false;
        const lastFieldId = fields[fields.length - 1].id;

        const frame = requestAnimationFrame(() => {
            const input = productInputRefs.current[lastFieldId];
            if (!input) return;

            input.focus({ preventScroll: true });
            input
                .closest<HTMLElement>("[data-product-row]")
                ?.scrollIntoView({ behavior: "smooth", block: "center" });
        });

        return () => cancelAnimationFrame(frame);
    }, [fields]);

    const getUnitFactor = (productId: string, unitId: string | undefined) => {
        const unit = (unitsByProduct[productId] ?? []).find(
            (candidate) => candidate.id === unitId
        );
        return getConversionFactor(unit?.conversion_factor);
    };

    const getUnitName = (productId: string, unitId: string | undefined) =>
        (unitsByProduct[productId] ?? []).find(
            (candidate) => candidate.id === unitId
        )?.name ?? "unidad";

    const getRowAvailability = (index: number) => {
        const productId = watchedItems[index]?.product_id ?? "";
        const baseStock = sourceStockByProduct[productId];

        if (!productId || baseStock === undefined) return null;

        const factor = getUnitFactor(
            productId,
            watchedItems[index]?.product_unit_id
        );
        const usedByOtherRows = watchedItems.reduce((sum, item, rowIndex) => {
            if (rowIndex === index || item.product_id !== productId) return sum;
            const quantity = Number(item.quantity ?? 0);
            if (!Number.isFinite(quantity) || quantity <= 0) return sum;
            return sum + quantity * getUnitFactor(productId, item.product_unit_id);
        }, 0);

        const remainingBase = baseStock - usedByOtherRows;

        return {
            base: remainingBase,
            inUnit: remainingBase / factor,
            unitName: getUnitName(
                productId,
                watchedItems[index]?.product_unit_id
            ),
            baseUnitName: baseUnitByProduct[productId] ?? "unidad base",
        };
    };

    const requestClose = async () => {
        if (isSubmitting || closeConfirmationRef.current) return;

        closeConfirmationRef.current = true;

        try {
            const result = await confirmAction(
                "¿Cerrar transferencia?",
                "Si cierras ahora, perderás los cambios que no hayas guardado.",
                "Sí, cerrar"
            );

            if (result.isConfirmed) onClose();
        } finally {
            closeConfirmationRef.current = false;
        }
    };

    const handleAddProduct = () => {
        focusNewProductRef.current = true;
        append({
            product_id: "",
            product_unit_id: "",
            quantity: undefined as unknown as number,
        });
    };

    /**
     * Consulta stock real en `(empresa_origen, almacén_origen)` antes de
     * permitir agregar el producto sin mezclar existencias del destino ni de
     * otros almacenes.
     */
    const handleProductSelect = async (index: number, product: Product) => {
        const fieldId = fields[index]?.id;
        const setError = (message: string) => {
            if (fieldId) {
                setRowStockErrors((previous) => ({
                    ...previous,
                    [fieldId]: message,
                }));
            }
        };

        if (!selectedSource) {
            const message = "Selecciona primero el almacén de origen.";
            setError(message);
            notify(message, "error");
            return;
        }

        const initialUnits = product.product_units ?? [];
        const initialDefault =
            initialUnits.find((unit) => unit.is_default) ?? initialUnits[0];

        setUnitsByProduct((previous) => ({
            ...previous,
            [product.id]: initialUnits,
        }));
        setBaseUnitByProduct((previous) => ({
            ...previous,
            [product.id]: product.unit_base || "unidad base",
        }));

        const available = await loadProductStock(product.id, selectedSource);

        if (available === null) {
            setError(
                `No se pudo consultar el stock en "${selectedSource.warehouseName}". Intente nuevamente.`
            );
            return;
        }

        if (available <= 0) {
            const message = `Sin stock disponible en "${selectedSource.warehouseName}" (${selectedSource.companyName}). ${formatAvailableStock(
                available,
                getConversionFactor(initialDefault?.conversion_factor),
                initialDefault?.name ?? product.unit_base ?? "unidad",
                product.unit_base ?? "unidad base"
            )}`;
            setError(message);
            notify(message, "error");
            return;
        }

        setValue(`items.${index}.product_id`, product.id, {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        });
        setValue(
            `items.${index}.product_unit_id`,
            initialDefault?.id ?? "",
            {
                shouldDirty: true,
                shouldTouch: true,
                shouldValidate: true,
            }
        );
        setValue(`items.${index}.quantity`, undefined as unknown as number);

        if (fieldId) {
            setRowStockErrors((previous) => {
                const next = { ...previous };
                delete next[fieldId];
                return next;
            });
        }

        const request = (unitRequestRef.current[product.id] ?? 0) + 1;
        unitRequestRef.current[product.id] = request;

        try {
            const response = await productUnitService.getAll(product.id);

            if (response.status !== 200) {
                throw new Error("No se pudieron cargar las unidades");
            }

            if (unitRequestRef.current[product.id] !== request) return;

            const loadedUnits = response.data;
            setUnitsByProduct((previous) => ({
                ...previous,
                [product.id]: loadedUnits,
            }));

            const loadedDefault =
                loadedUnits.find((unit) => unit.is_default) ?? loadedUnits[0];
            const currentUnitId = getValues(`items.${index}.product_unit_id`);

            if (
                getValues(`items.${index}.product_id`) === product.id &&
                (!currentUnitId || currentUnitId === initialDefault?.id)
            ) {
                setValue(
                    `items.${index}.product_unit_id`,
                    loadedDefault?.id ?? "",
                    {
                        shouldDirty: true,
                        shouldTouch: true,
                        shouldValidate: true,
                    }
                );
            }
        } catch (error) {
            console.error("Error cargando unidades:", error);
            notify("No se pudieron cargar las unidades del producto", "error");
        }
    };

    const handleClearProduct = (index: number) => {
        setValue(`items.${index}.product_id`, "", {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        });
        setValue(`items.${index}.product_unit_id`, "", {
            shouldDirty: true,
            shouldTouch: true,
            shouldValidate: true,
        });
        setValue(`items.${index}.quantity`, undefined as unknown as number);

        const fieldId = fields[index]?.id;
        if (fieldId) {
            setRowStockErrors((previous) => {
                const next = { ...previous };
                delete next[fieldId];
                return next;
            });
        }
    };

    /** Revalida stock fresco en origen descontando lo ya agregado en el formulario. */
    const validateStock = async (
        form: StockMovementForm,
        source: SourceOption
    ) => {
        const requirements: StockRequirement[] = form.items.map((item) => ({
            productId: item.product_id,
            factor: getUnitFactor(item.product_id, item.product_unit_id),
            requiredBase:
                Number(item.quantity) *
                getUnitFactor(item.product_id, item.product_unit_id),
            unitName: getUnitName(item.product_id, item.product_unit_id),
            baseUnitName: baseUnitByProduct[item.product_id] ?? "unidad base",
        }));

        const { shortages, fetchFailed } =
            await validateSourceStockAvailability(
                source.companyId,
                source.warehouseId,
                requirements
            );

        const errorsByRow: Record<string, string> = {};

        if (fetchFailed) {
            const message = `No se pudo validar el stock en "${source.warehouseName}". Intente nuevamente.`;
            fields.forEach((field) => {
                errorsByRow[field.id] = message;
            });
            setRowStockErrors(errorsByRow);
            return false;
        }

        for (const shortage of shortages) {
            form.items.forEach((item, rowIndex) => {
                if (item.product_id !== shortage.productId) return;
                const fieldId = fields[rowIndex]?.id;
                if (fieldId) errorsByRow[fieldId] = shortage.message;
            });
        }

        setRowStockErrors(errorsByRow);
        return shortages.length === 0;
    };


    const onSubmit = async (form: StockMovementForm) => {
        if (!context) {
            notify(
                "No se pudo determinar el contexto de la sesión",
                "error"
            );
            return;
        }

        const source = selectedSource ?? sourceOptions.find(
            (option) =>
                option.warehouseId === form.source_warehouse_id &&
                option.warehouseId !== context.warehouseId
        );

        if (!source) {
            notify(
                "El almacén de origen no puede ser el mismo que el destino",
                "error"
            );
            return;
        }

        if (!source.companyId) {
            notify(
                `No se pudo determinar la empresa de "${source.warehouseName}"`,
                "error"
            );
            return;
        }

        try {
            // 1. Validar stock actualizado.
            const stockIsValid = await validateStock(form, source);

            if (!stockIsValid) {
                notify(
                    "Revise el stock disponible en el almacén de origen",
                    "error"
                );
                return;
            }

            // 2. Crear transferencia.
            const response = await stockMovementService.create({
                source_warehouse_id: source.warehouseId,
                target_warehouse_id: context.warehouseId,
                source_company_id: source.companyId,
                target_company_id: context.companyId,
                ...(form.notes?.trim()
                    ? { notes: form.notes.trim() }
                    : {}),
                items: form.items.map((item) => ({
                    product_id: item.product_id,
                    product_unit_id: item.product_unit_id,
                    quantity: Number(item.quantity),
                })),
            });

            if (
                response.status !== 200 &&
                response.status !== 201
            ) {
                throw new Error(
                    "No se pudo registrar el traspaso."
                );
            }

            // 3. Obtener ID del traspaso creado.
            const movementId = response.data?.id;

            if (!movementId) {
                throw new Error(
                    "El traspaso fue creado, pero la API no devolvió su ID. No se puede confirmar automáticamente."
                );
            }

            // 4. Confirmar inmediatamente el traspaso.
            const completeResponse =
                await stockMovementService.complete(movementId);

            if (
                completeResponse.status !== 200 &&
                completeResponse.status !== 201
            ) {
                throw new Error(
                    "El traspaso fue creado, pero no pudo confirmarse."
                );
            }

            // 5. Éxito solamente después de confirmar.
            notify(
                "Traspaso realizado y confirmado correctamente",
                "success"
            );

            // 6. Cerrar modal.
            onClose();

            // 7. Actualizar listado.
            triggerRefresh();

        } catch (error) {
            console.error(
                "Error registrando o confirmando transferencia:",
                error
            );

            notify(
                getApiErrorMessage(
                    error,
                    "No se pudo completar el traspaso"
                ),
                "error"
            );
        }
    };

    const submitForm = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void handleSubmit(onSubmit)(event);
    };

    const sourceSelectOptions = sourceOptions.map((option) => ({
        id: option.id,
        name: `${option.warehouseName} — ${option.companyName}`,
    }));

    return (
        <Dialog
            open
            onOpenChange={(value) => {
                if (!value) void requestClose();
            }}
        >
            <DialogContent className="min-h-[75dvh] max-h-[95dvh] overflow-y-auto sm:max-w-2xl lg:max-w-5xl">
                <DialogHeader>
                    <DialogTitle className="font-bold text-2xl">
                        Nueva transferencia de stock
                    </DialogTitle>
                </DialogHeader>

                {!context ? (
                    <EmptyState
                        icon={AlertCircle}
                        title="No se pudo determinar el contexto de la sesión"
                        description="Selecciona una empresa activa con almacén asignado antes de registrar un traspaso."
                    />
                ) : sourceOptions.length === 0 ? (
                    <EmptyState
                        icon={AlertCircle}
                        title="No hay almacenes de origen disponibles"
                        description="Debe existir al menos un almacén activo distinto al de tu sesión para realizar la transferencia."
                    />
                ) : (
                    <form onSubmit={submitForm} className="flex flex-col gap-5">
                        <div className="flex items-start gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                            <Info className="mt-0.5 size-4 shrink-0" />
                            <p>
                                Siempre recibes los productos en tu almacén
                                actual (destino automático). Puedes elegir
                                cualquier almacén registrado como{" "}
                                <strong className="text-foreground">origen</strong>;
                                el stock mostrado y validado corresponde
                                exclusivamente a ese almacén. Al confirmarse,
                                descontará el origen e incrementará el destino.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="rounded-lg border bg-muted/30 p-3">
                                <p className="text-xs text-muted-foreground">
                                    Almacén de destino (sesión, no editable)
                                </p>
                                <p className="mt-1 text-sm font-semibold text-foreground">
                                    {context.companyName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {context.warehouseName}
                                </p>
                            </div>

                            <Controller
                                name="source_warehouse_id"
                                control={control}
                                render={({ field }) => (
                                    <SimpleSelector
                                        label="Almacén de origen (consultar stock)"
                                        options={sourceSelectOptions}
                                        value={selectedSourceKey}
                                        onSelect={(id) =>
                                            handleSourceWarehouseChange(
                                                field.onChange,
                                                id
                                            )
                                        }
                                        error={errors.source_warehouse_id}
                                    />
                                )}
                            />
                        </div>

                        <InputText
                            name="notes"
                            label="Notas (opcional)"
                            placeholder="Ej. Reabastecimiento desde otro almacén"
                            register={register}
                            error={errors.notes}
                        />

                        <div className="flex flex-col gap-3">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-semibold text-foreground">
                                        Productos a trasladar
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {!selectedSource
                                            ? "Selecciona el almacén de origen para consultar su stock."
                                            : sourceCompanyMissing
                                              ? stockError
                                              : sourceStockLoading
                                                ? `Consultando stock en "${selectedSource.warehouseName}" (${selectedSource.companyName})...`
                                                : stockError
                                                  ? stockError
                                                  : Object.keys(
                                                        sourceStockByProduct
                                                    ).length === 0
                                                    ? `El almacén "${selectedSource.warehouseName}" (${selectedSource.companyName}) no tiene existencias registradas.`
                                                    : `Stock real en "${selectedSource.warehouseName}" (${selectedSource.companyName}); los productos sin existencias no se pueden seleccionar.`}
                                    </p>
                                </div>

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleAddProduct}
                                >
                                    <Plus className="mr-1.5 size-4" />
                                    Agregar producto
                                </Button>
                            </div>

                            {fields.length === 0 ? (
                                <EmptyState
                                    compact
                                    icon={Plus}
                                    title="Sin productos agregados"
                                    description="Agrega al menos un producto y la cantidad a trasladar."
                                />
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {fields.map((field, index) => {
                                        const productId =
                                            watchedItems[index]?.product_id ?? "";
                                        const unitOptions =
                                            unitsByProduct[productId] ?? [];
                                        const availability =
                                            getRowAvailability(index);
                                        const rowError =
                                            rowStockErrors[field.id];

                                        return (
                                            <div
                                                key={field.id}
                                                data-product-row
                                                className="grid grid-cols-1 items-start gap-3 rounded-lg border bg-muted/20 p-3 md:grid-cols-[minmax(0,2fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_auto]"
                                            >
                                                <div>
                                                    <input
                                                        type="hidden"
                                                        {...register(
                                                            `items.${index}.product_id`
                                                        )}
                                                    />
                                                    <StockProductSelector
                                                        key={`${selectedSource?.companyId ?? "none"}-${selectedSource?.warehouseId ?? "none"}`}
                                                        label={`Producto ${index + 1}`}
                                                        source={
                                                            selectedSource &&
                                                            !sourceCompanyMissing
                                                                ? selectedSource
                                                                : null
                                                        }
                                                        stockByProduct={
                                                            sourceStockByProduct
                                                        }
                                                        stockLoading={
                                                            sourceStockLoading
                                                        }
                                                        stockError={stockError}
                                                        onRetryStock={() => {
                                                            if (selectedSource)
                                                                void loadSourceStock(
                                                                    selectedSource
                                                                );
                                                        }}
                                                        value={productId}
                                                        inputRef={(input) => {
                                                            productInputRefs.current[
                                                                field.id
                                                            ] = input;
                                                        }}
                                                        error={
                                                            errors.items?.[
                                                                index
                                                            ]?.product_id
                                                        }
                                                        onSelect={(product) => {
                                                            void handleProductSelect(
                                                                index,
                                                                product
                                                            );
                                                        }}
                                                        onClear={() =>
                                                            handleClearProduct(
                                                                index
                                                            )
                                                        }
                                                    />
                                                </div>

                                                <Controller
                                                    name={`items.${index}.product_unit_id`}
                                                    control={control}
                                                    render={({
                                                        field: unitField,
                                                    }) => (
                                                        <SimpleSelector
                                                            label="Unidad"
                                                            options={unitOptions.map(
                                                                (unit) => ({
                                                                    id: unit.id,
                                                                    name: [
                                                                        unit.name,
                                                                        `x${unit.conversion_factor}`,
                                                                    ]
                                                                        .filter(
                                                                            Boolean
                                                                        )
                                                                        .join(
                                                                            " "
                                                                        ),
                                                                })
                                                            )}
                                                            value={
                                                                unitField.value ||
                                                                undefined
                                                            }
                                                            onSelect={
                                                                unitField.onChange
                                                            }
                                                            error={
                                                                errors.items?.[
                                                                    index
                                                                ]
                                                                    ?.product_unit_id
                                                            }
                                                        />
                                                    )}
                                                />

                                                <div className="flex flex-col gap-1">
                                                    <InputText
                                                        name={`items.${index}.quantity`}
                                                        label="Cantidad"
                                                        type="number"
                                                        step="any"
                                                        register={register}
                                                        registerOptions={{
                                                            setValueAs: (
                                                                value: unknown
                                                            ) =>
                                                                value === "" ||
                                                                value == null
                                                                    ? undefined
                                                                    : Number(
                                                                          value
                                                                      ),
                                                        }}
                                                        error={
                                                            errors.items?.[index]
                                                                ?.quantity
                                                        }
                                                    />

                                                    {productId &&
                                                        (sourceStockLoading ? (
                                                            <p className="text-[11px] text-muted-foreground">
                                                                Validando stock...
                                                            </p>
                                                        ) : availability ? (
                                                            <p
                                                                className={`text-[11px] ${
                                                                    availability.inUnit <
                                                                    0
                                                                        ? "text-red-600"
                                                                        : "text-muted-foreground"
                                                                }`}
                                                            >
                                                                Disponible:{" "}
                                                                {formatNumber(
                                                                    availability.inUnit,
                                                                    quantityOptions
                                                                )}{" "}
                                                                {
                                                                    availability.unitName
                                                                }{" "}
                                                                (
                                                                {formatNumber(
                                                                    availability.base,
                                                                    quantityOptions
                                                                )}{" "}
                                                                {
                                                                    availability.baseUnitName
                                                                }
                                                                )
                                                            </p>
                                                        ) : (
                                                            <p className="text-[11px] text-amber-600">
                                                                Sin stock
                                                                registrado en
                                                                origen
                                                            </p>
                                                        ))}
                                                </div>

                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="mt-6 text-red-500"
                                                    onClick={() =>
                                                        remove(index)
                                                    }
                                                    title="Quitar producto"
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>

                                                {rowError && (
                                                    <p className="text-[13px] text-red-500 md:col-span-4">
                                                        {rowError}
                                                    </p>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {errors.items?.root?.message && (
                                <p className="text-[13px] text-red-500">
                                    {errors.items.root.message}
                                </p>
                            )}
                        </div>

                        <div className="flex items-center gap-2 border-t pt-4">
                            <div className="ml-auto flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => void requestClose()}
                                    disabled={isSubmitting}
                                >
                                    Cancelar
                                </Button>

                                <Button
                                    type="submit"
                                    disabled={
                                        isSubmitting || sourceStockLoading
                                    }
                                >
                                    {isSubmitting
                                        ? "Guardando..."
                                        : "Guardar traspaso"}
                                </Button>
                            </div>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}

export default function StockMovementFormModal({
    context,
    sourceOptions,
}: StockMovementFormModalProps) {
    const { createOpen, formSession, close } = useStockMovementStore();

    // Se remonta en cada apertura para reiniciar el formulario y sus cachés.
    if (!createOpen) return null;

    return (
        <StockMovementForm
            key={formSession}
            context={context}
            sourceOptions={sourceOptions}
            onClose={close}
        />
    );
}
