"use client";

import { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import {
  MoreHorizontal,
  Printer,
  Check,
  X,
  FileText,
  RefreshCw,
  Pencil,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDate } from "@/hooks/dateFormat";
import { useToast } from "@/hooks/useToast";
import Swal from "sweetalert2";
import { Sale } from "@/modules/sales/sale/types/sale.types";
import { translateSaleStatus } from "@/modules/sales/sale/utils";
import { saleService } from "@/modules/sales/sale/services/sale.service";
import { useReceiptStore } from "@/modules/sales/sale/store/ticket.store";
import { sale_status } from "@/types/types";
import CancelSaleDialog from "@/modules/sales/sale/components/CancelSaleDialog";
import { useSaleStore } from "@/modules/sales/sale/store/sale.store";
import { saleDetailToForm } from "@/modules/sales/sale/utils/saleToForm";

interface ColumnsProps {
  fetchData: () => Promise<void>;
}

type ReceiptEmissionStatus = "issued" | "pending" | "partial";

function getReceiptEmissionStatus(sale: Sale): ReceiptEmissionStatus | null {
  const items = sale.sale_items ?? [];
  if (!items.length || items.some((item) => !item.id)) return null;

  const issuedSaleItemIds = new Set(
    (sale.issued_documents ?? [])
      .filter((document) => document.document_type.startsWith("boleta"))
      .flatMap((document) =>
        document.issued_document_items?.map((link) => link.sale_item_id) ?? []
      )
  );
  const issuedCount = items.filter((item) => issuedSaleItemIds.has(item.id)).length;

  if (issuedCount === 0) return "pending";
  if (issuedCount === items.length) return "issued";
  return "partial";
}

const receiptEmissionStatusLabels: Record<ReceiptEmissionStatus, string> = {
  issued: "Emitido",
  pending: "Pendiente de emisión",
  partial: "Emisión parcial",
};

const receiptEmissionStatusStyles: Record<ReceiptEmissionStatus, string> = {
  issued: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  partial: "bg-sky-50 text-sky-700 ring-sky-600/20",
};

export const getColumns = ({ fetchData }: ColumnsProps): ColumnDef<Sale>[] => [
  {
    accessorFn: (row) =>
      row?.issued_documents?.filter(doc => doc?.document_type === "order_note")?.[0]?.series +
      "-" +
        row?.issued_documents?.filter(doc => doc?.document_type === "order_note")?.[0]?.number,
    id: "Serie",
    header: "Serie",
  },
  {
    accessorFn: (row) =>
      row.customers?.full_name ??
      (row.is_anonymous ? "CLIENTES VARIOS" : "Sin cliente"),
    id: "Cliente",
    header: "Cliente",
  },
  {
    accessorFn: (row) => formatDate(row.sale_date),
    id: "Fecha",
    header: "Fecha de venta",
  },
  {
    accessorFn: (row) => translateSaleStatus(row.status),
    id: "Estado",
    header: "Estado",
  },
  {
    accessorFn: (row) => {
      const status = getReceiptEmissionStatus(row);
      return status ? receiptEmissionStatusLabels[status] : "No disponible";
    },
    id: "Estado de emisión de boletas",
    header: "Estado de E. de boletas",
    cell: ({ row }) => {
      const status = getReceiptEmissionStatus(row.original);

      return status ? (
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${receiptEmissionStatusStyles[status]}`}
        >
          {receiptEmissionStatusLabels[status]}
        </span>
      ) : (
        <span className="text-xs text-muted-foreground">No disponible</span>
      );
    },
  },
  {
    id: "Opciones",
    header: "Opciones",
    cell: ({ row }) => (
      <SaleActions sale={row.original} fetchData={fetchData} />
    ),
  },
];

function SaleActions({
  sale,
  fetchData,
}: {
  sale: Sale;
  fetchData: () => Promise<void>;
}) {
  const { notify } = useToast();
  const router = useRouter();
  const { openCreate } = useReceiptStore();
  const startEdit = useSaleStore((state) => state.startEdit);
  const [cancelOpen, setCancelOpen] = useState(false);

  const handleEdit = async () => {
    try {
      const response = await saleService.getById(sale.id);
      if (response.data.can_edit === false) {
        await Swal.fire({
          title: "No se puede editar",
          text:
            response.data.edit_block_reason ??
            "La venta ya no se encuentra editable.",
          icon: "warning",
          confirmButtonText: "Aceptar",
        });
        return;
      }

      startEdit(saleDetailToForm(response.data), sale.id);
      router.push("/sales/sale/add");
    } catch (error) {
      console.error("Error preparando edición de venta:", error);
      await Swal.fire({
        title: "Error",
        text: "No se pudo cargar la venta para editar.",
        icon: "error",
        confirmButtonText: "Aceptar",
      });
    }
  };

  const handleConfirm = async () => {
    const result = await Swal.fire({
      title: "¿Estás seguro?",
      text: `Se confirmará la venta "${sale.total}".`,
      icon: "info",
      showCancelButton: true,
      confirmButtonText: "Sí, confirmar",
      cancelButtonText: "Cancelar",
      reverseButtons: true,
      customClass: {
        confirmButton:
          "bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2 rounded-lg ml-2",
        cancelButton:
          "bg-gray-500 hover:bg-gray-600 text-white font-medium px-4 py-2 rounded-lg mr-2",
      },
      buttonsStyling: false,
    });

    if (!result.isConfirmed) return;

    try {
      await saleService.complete(sale.id);
      await Swal.fire({
        title: "¡Confirmado!",
        text: "La venta fue confirmada correctamente.",
        icon: "success",
        confirmButtonText: "Aceptar",
      });
      notify("Venta confirmada correctamente", "success", 3000);
      await fetchData();
    } catch (error) {
      Swal.fire({
        title: "Error",
        text: "No se pudo confirmar la venta.",
        icon: "error",
      });
      notify("Error al confirmar la venta", "error", 3000);
      console.error(error);
    }
  };

  const openPdf = (base64: string) => {
    const cleanBase64 = base64.includes(",") ? base64.split(",")[1] : base64;
    const byteCharacters = atob(cleanBase64);
    const byteNumbers = new Array(byteCharacters.length);

    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }

    const blob = new Blob([new Uint8Array(byteNumbers)], {
      type: "application/pdf",
    });
    const pdfUrl = URL.createObjectURL(blob);
    window.open(pdfUrl, "_blank");
    setTimeout(() => URL.revokeObjectURL(pdfUrl), 10000);
  };

  const handlePrint = async () => {
    const result = await Swal.fire({
      title: "¿Estás seguro?",
      text: `Se va imprimir "${sale.total}".`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Sí, imprimir",
      cancelButtonText: "No, volver",
      reverseButtons: true,
      customClass: {
        confirmButton:
          "bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2 rounded-lg ml-2",
        cancelButton:
          "bg-gray-500 hover:bg-gray-600 text-white font-medium px-4 py-2 rounded-lg mr-2",
      },
      buttonsStyling: false,
    });

    if (!result.isConfirmed) return;

    try {
      const response = await saleService.getNoteById(sale.id);
      const notaPedidoBase64 = response.data?.base64;

      if (!notaPedidoBase64) {
        throw new Error("No se recibió el comprobante.");
      }

      openPdf(notaPedidoBase64);
      notify("Comprobante abierto correctamente", "success", 3000);
    } catch (error) {
      console.error(error);
      Swal.fire({
        title: "Error",
        text: "No se pudo abrir el comprobante de la venta.",
        icon: "error",
      });
      notify("Error al imprimir la venta", "error", 3000);
    }
  };

  const handleEmit = async () => {
    try {
      const response = await saleService.getById(sale.id);
      if (response.status !== 200) {
        throw new Error("No se pudo obtener la venta");
      }
      openCreate(response.data.id);
    } catch (error) {
      console.error("Error obteniendo venta:", error);
      notify("No se pudo obtener la información de la venta", "error", 3000);
    }
  };

  const isCancelled = sale.status === sale_status.cancelled;
  const isCancellationPending =
    sale.status === sale_status.cancellation_pending;
  const canEdit =
    sale.status === sale_status.pending ||
    sale.status === sale_status.paid ||
    sale.status === sale_status.delivered;

  const canEmit =
    sale.status === sale_status.pending ||
    sale.status === sale_status.paid ||
    sale.status === sale_status.delivered;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            title="Acciones"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Acciones</DropdownMenuLabel>
          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={handleConfirm}
            disabled={sale.status !== sale_status.pending}
            className="cursor-pointer"
          >
            <Check className="mr-2 h-4 w-4 text-green-600" />
            Confirmar venta
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={handleEdit}
            disabled={!canEdit}
            className="cursor-pointer"
          >
            <Pencil className="mr-2 h-4 w-4 text-sky-600" />
            Editar venta
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => setCancelOpen(true)}
            disabled={isCancelled}
            className="cursor-pointer"
          >
            {isCancellationPending ? (
              <RefreshCw className="mr-2 h-4 w-4 text-amber-600" />
            ) : (
              <X className="mr-2 h-4 w-4 text-red-600" />
            )}
            {isCancellationPending ? "Reintentar anulación" : "Anular venta"}
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={handlePrint}
            disabled={isCancelled}
            className="cursor-pointer"
          >
            <Printer className="mr-2 h-4 w-4 text-gray-600" />
            Imprimir nota de pedido
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={handleEmit}
            disabled={!canEmit}
            className="cursor-pointer"
          >
            <FileText className="mr-2 h-4 w-4 text-blue-600" />
            Emitir boleta/factura
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CancelSaleDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        sale={sale}
        onSuccess={fetchData}
      />
    </>
  );
}
