import { create } from "zustand";

interface KardexStore {
    detailId: string | null;

    openDetail: (id: string) => void;
    close: () => void;
}

export const useKardexStore = create<KardexStore>((set) => ({
    detailId: null,

    openDetail: (id) => set({ detailId: id }),
    close: () => set({ detailId: null }),
}));
