import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { InvoiceData } from "@/schemas/invoice";

export interface HistoryEntry {
  readonly id: string;
  readonly data: InvoiceData;
  readonly imagePreview: string;
  readonly createdAt: string;
}

interface InvoiceStore {
  readonly history: ReadonlyArray<HistoryEntry>;
  addInvoice: (data: InvoiceData, imagePreview: string) => void;
  removeInvoice: (id: string) => void;
  clearHistory: () => void;
}

const MAX_HISTORY = 50;

export const useInvoiceStore = create<InvoiceStore>()(
  persist(
    (set) => ({
      history: [],

      addInvoice: (data, imagePreview) =>
        set((state) => {
          const entry: HistoryEntry = {
            id: crypto.randomUUID(),
            data,
            imagePreview,
            createdAt: new Date().toISOString(),
          };
          const updated = [entry, ...state.history].slice(0, MAX_HISTORY);
          return { history: updated };
        }),

      removeInvoice: (id) =>
        set((state) => ({
          history: state.history.filter((entry) => entry.id !== id),
        })),

      clearHistory: () => set({ history: [] }),
    }),
    {
      name: "invoice-snap-history",
    }
  )
);