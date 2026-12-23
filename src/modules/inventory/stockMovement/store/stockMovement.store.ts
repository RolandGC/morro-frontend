import { create } from "zustand";

interface StockMovementStore {
    createOpen: boolean;
    detailId: string | null;
    formSession: number;
    refreshVersion: number;

    openCreate: () => void;
    openDetail: (id: string) => void;
    close: () => void;
    triggerRefresh: () => void;
}

export const useStockMovementStore = create<StockMovementStore>((set) => ({
    createOpen: false,
    detailId: null,
    formSession: 0,
    refreshVersion: 0,

    openCreate: () =>
        set((state) => ({
            createOpen: true,
            detailId: null,
            formSession: state.formSession + 1,
        })),
    openDetail: (id) => set({ detailId: id, createOpen: false }),
    close: () => set({ createOpen: false, detailId: null }),
    triggerRefresh: () =>
        set((state) => ({ refreshVersion: state.refreshVersion + 1 })),
}));
