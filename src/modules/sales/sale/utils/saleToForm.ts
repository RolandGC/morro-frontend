import { sale_type } from "@/types/types";
import type { SaleForm } from "../validators/saleSchema";
import type { SaleDetail } from "../types/sale.types";

export function saleDetailToForm(sale: SaleDetail): SaleForm {
  return {
    company_id: sale.company_id ?? "",
    warehouse_id: sale.warehouse_id ?? "",
    customer_id: sale.is_anonymous ? "" : sale.customer_id ?? "",
    is_anonymous: sale.is_anonymous === true,
    price_list_id: sale.price_list_id ?? undefined,
    currency_id: sale.currency_id ?? "",
    exchange_rate: Number(sale.exchange_rate ?? 1),
    sale_type: sale.sale_type ?? sale_type.cash,
    sale_date: sale.sale_date || undefined,
    items: (sale.sale_items ?? []).map((item) => ({
      product_id: item.product_id,
      product_unit_id: item.product_unit_id,
      quantity: Number(item.quantity ?? 0),
      unit_quantity: Number(item.unit_quantity ?? 1),
      unit_price: Number(item.unit_price ?? 0),
      igv_amount: Number(item.igv_amount ?? 0),
      subtotal: Number(item.subtotal ?? 0),
      is_bonus: item.is_bonus === true,
    })),
    payments: (sale.sale_payments ?? []).map((payment) => ({
      payment_account_id:
        payment.payment_account_id ?? payment.payment_accounts?.id ?? "",
      currency_id: payment.currency_id ?? sale.currency_id ?? "",
      amount: Number(payment.amount ?? 0),
      exchange_rate: Number(payment.exchange_rate ?? 1),
      notes: payment.notes ?? "",
    })),
  };
}
