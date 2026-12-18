# Módulo Kardex (frontend)

## Alcance

Módulo de solo lectura integrado en `Inventario → Kardex` (`/inventory/kardex`).
Consume los endpoints existentes del backend sin modificaciones. No se agregaron
dependencias ni se tocó otro módulo de negocio.

## Endpoints consumidos

| Método | Endpoint | Uso en el frontend | Permiso |
| --- | --- | --- | --- |
| `GET` | `/api/kardex` | Listado paginado y filtrado | `kardex.read` |
| `GET` | `/api/kardex/:id` | Detalle de un movimiento (bajo demanda) | `kardex.read` |

El endpoint `GET /api/kardex/product/:productId` ya está declarado en
`src/config/endPoints.ts`, pero no se usa: `GET /api/kardex` con `product_id`
resuelve el mismo caso y evita duplicar rutas de consulta.

No existe `POST/PATCH/DELETE /api/kardex`: el backend genera las filas
automáticamente al completar o anular compras, ventas, devoluciones, ajustes y
transferencias. Por eso el módulo no tiene acciones de edición.

## Contrato real verificado

Query params aceptados por `QueryKardexDto` (cualquier parámetro adicional
devuelve 400 por `forbidNonWhitelisted`):

- `product_id`, `warehouse_id`, `company_id` (UUID).
- `movement_type`: `purchase | sale | transfer | adjustment`.
- `date_from`, `date_to` (ISO 8601).
- `page` (default 1), `limit` (default 20, máximo 100).

Respuesta: `{ data: KardexEntry[], meta: { total, page, limit, totalPages } }`.
Los decimales de Prisma llegan como **string** (`"10"`, `"0"`), por lo que los
tipos del módulo los declaran como `number | string | null`. El listado y el
detalle incluyen `products`, `warehouses` y `users`; **no** incluyen `companies`.
Orden fijo del backend: `created_at desc`.

Smoke de solo lectura sobre `http://localhost:4000/api`:

- `company_id=fdcb2834-...`: 86 movimientos.
- `movement_type=sale`: 59 movimientos.
- `date_from=2026-12-18T00:00:00.000-05:00&date_to=2026-12-18T23:59:59.999-05:00`: 1 movimiento.
- `date_from=2030-01-01T00:00:00.000-05:00`: 0 movimientos.
- `GET /api/kardex/:id`: devuelve la misma fila solicitada.

## Decisiones de implementación

- **Empresa activa obligatoria**: el backend **no** deriva `company_id` del JWT.
  La pantalla toma la empresa de `localStorage.selected_company` y envía
  `company_id` en cada consulta. Si no hay empresa activa, no se consulta el
  listado, para evitar mostrar movimientos de todas las empresas.
- **Rango de fechas inclusivo**: `new Date(date_to)` corta a medianoche si se
  envía solo `YYYY-MM-DD`. `src/modules/inventory/kardex/utils/kardexQuery.ts`
  convierte "Desde" a `T00:00:00.000-05:00` y "Hasta" a `T23:59:59.999-05:00`,
  zona fijada por `TZ=America/Lima` en el backend.
- **Filtros soportados**: almacén, producto, tipo de movimiento y rango de
  fechas. No se envían parámetros no declarados en el DTO.
- **Producto**: `SearchableSelector` reutilizado, con búsqueda por `name` a
  través de `productService` y resolución por id para conservar la selección al
  paginar.
- **Consultas obsoletas**: cada petición lleva un id secuencial; si el usuario
  cambia filtros o página antes de que responda una consulta anterior, esa
  respuesta se descarta y no sobrescribe la tabla.
- **Detalle**: modal bajo demanda con el mismo patrón que
  `StockComparisonDetailModal` (store de `detailId`, `active` flag, estados de
  carga y error).
- **Badges locales** por tipo de movimiento, con el mismo estilo de los módulos
  de inventario existentes.

Estructura creada:

```text
src/app/(protected)/inventory/kardex/{page.tsx,columns.tsx}
src/modules/inventory/kardex/
  components/{KardexDataTable,KardexDetailModal,KardexMovementBadge}.tsx
  constants/kardex.constants.ts
  services/kardex.service.ts
  store/kardex.store.ts
  types/kardex.types.ts
  utils/kardexQuery.ts
```

Registros de integración mínimos: entrada en `src/components/app-sidebar.tsx`
y nombre de ruta en `src/components/app-breadcrumb.tsx`.

## Limitaciones del backend (no resueltas en frontend)

1. **Sin filtros adicionales**: no existen `reference_id`, `reference_type`,
   `created_by`, lote, documento, número de serie ni búsqueda textual sobre
   kardex; agregarlos como query param produce 400.
2. **Sin orden configurable**: siempre `created_at desc`. No se puede pedir
   orden ascendente.
3. **Sin saldo acumulado calculado por la API**: `stock_before` y `stock_after`
   son instantáneos por fila. El módulo muestra exactamente esos valores; no
   calcula un "saldo final" ni totales de entradas/salidas.
4. **Sin distinción de origen dentro de `reference_type`**: `purchase` incluye
   devoluciones y `stock_movement` incluye ajustes. La UI usa etiquetas
   "Compra / devolución" y "Movimiento / ajuste" y lo aclara en el detalle.
5. **Sin lote ni unidad original**: las cantidades están convertidas a unidad
   base y kardex no expone `product_units` ni `lots`.
6. **Sin razón de ajuste ni marca de reversión**: `stock_adjustments.reason` y
   el flag de anulación viven en otras tablas; no se muestran como si fueran
   datos de kardex.
7. **Sin nombre de empresa en la respuesta**: solo `company_id`. La pantalla
   usa la empresa activa del frontend y no muestra un nombre inventado.
8. **Sin exportación**: no existe `/kardex/export`; no se agregó un botón de
   exportación que no tuviera respaldo real.
9. **Sin escritura**: no hay endpoints para registrar o corregir movimientos de
   kardex manualmente.
