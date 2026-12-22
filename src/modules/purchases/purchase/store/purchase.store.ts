import { create } from "zustand";
import { Purchase, PurchaseDetail, PurchaseEditContext, PurchaseItem } from "../types/purchase.types";
import { PurchaseForm } from "../validators/purchaseSchema";

const initialState: PurchaseForm = {
  company_id: "",
  warehouse_id: "",
  supplier_id: "",
  currency_id: "",
  exchange_rate: 1,
  reference_doc: "",
  purchase_date: "",
  items: [],
};

interface PurchaseStore {
  open: boolean;
  isEditing: boolean;
  purchase: PurchaseForm;
  purchase_id: string | null;
  purchases: Purchase[];

  openCreate: () => void;
  purchase_status: Purchase["status"] | null;
  edit_context: PurchaseEditContext | null;
  edit_detail: PurchaseDetail | null;
  openEdit: (
    purchase: PurchaseForm,
    purchase_id: string | null,
    meta?: {
      status?: Purchase["status"] | null;
      edit_context?: PurchaseEditContext | null;
      detail?: PurchaseDetail | null;
    }
  ) => void;
  close: () => void;
  reset: () => void;

  setPurchases: (purchases: Purchase[]) => void;

  updateField: <K extends keyof PurchaseForm>(
    field: K,
    value: PurchaseForm[K]
  ) => void;

  addItem: (item: PurchaseItem) => void;
  updateItem: (
    index: number,
    item: Partial<PurchaseItem>
  ) => void;
  removeItem: (index: number) => void;
  setItems: (items: PurchaseItem[]) => void;
}

export const usePurchaseStore = create<PurchaseStore>((set) => ({
  open: false,
  isEditing: false,
  purchase: initialState,
  purchase_id: null,
  purchase_status: null,
  edit_context: null,
  edit_detail: null,
  purchases: [],

  openCreate: () =>
    set({
      open: true,
      isEditing: false,
      purchase: initialState,
      purchase_id: null,
      purchase_status: null,
      edit_context: null,
      edit_detail: null,
    }),

  openEdit: (purchase, purchase_id, meta) =>
    set({
      open: true,
      isEditing: true,
      purchase,
      purchase_id,
      purchase_status: meta?.status ?? null,
      edit_context: meta?.edit_context ?? null,
      edit_detail: meta?.detail ?? null,
    }),

  close: () =>
    set({
      open: false,
    }),

  reset: () =>
    set({
      purchase: initialState,
      purchase_id: null,
      purchase_status: null,
      edit_context: null,
      edit_detail: null,
      isEditing: false,
    }),

  setPurchases: (purchases) =>
    set({
      purchases,
    }),

  updateField: (field, value) =>
    set((state) => ({
      purchase: {
        ...state.purchase,
        [field]: value,
      },
    })),

  
addItem: (item) =>
    set((state) => ({
        purchase: {
            ...state.purchase,
      items: [
        ...state.purchase.items,
        {
          ...item,
          expiry_date: item.expiry_date ?? undefined,
        },
      ],
        },
    })),

  updateItem: (index, item) =>
    set((state) => ({
      purchase: {
        ...state.purchase,
        items: state.purchase.items.map((current, i) =>
          i === index
            ? {
                ...current,
                ...item,
                expiry_date:
                  item.expiry_date === null
                    ? undefined
                    : item.expiry_date ?? current.expiry_date,
              }
            : current
        ),
      },
    })),

removeItem: (index) =>
    set((state) => ({
        purchase: {
            ...state.purchase,
            items: state.purchase.items.filter(
                (_, i) => i !== index
            ),
        },
    })),

setItems: (items) =>
    set((state) => ({
        purchase: {
            ...state.purchase,
      items: items.map((item) => ({
        ...item,
        expiry_date: item.expiry_date ?? undefined,
      })),
        },
    })),
}));
