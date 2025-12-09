"use client";

import { useState } from "react";
import { useInvoiceStore } from "@/stores/invoice-store";
import type { InvoiceData } from "@/schemas/invoice";

interface HistoryPanelProps {
  onSelect: (data: InvoiceData) => void;
}

export function HistoryPanel({ onSelect }: HistoryPanelProps) {
  const { history, removeInvoice, clearHistory } = useInvoiceStore();
  const [isOpen, setIsOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  if (history.length === 0) return null;

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 left-4 z-50 rounded-full bg-zinc-900 p-3 text-white shadow-lg md:hidden dark:bg-zinc-100 dark:text-zinc-900"
        aria-label="Toggle history"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </button>

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 w-72 transform overflow-y-auto border-r border-zinc-200 bg-white p-4 transition-transform dark:border-zinc-800 dark:bg-zinc-950
          md:relative md:translate-x-0
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            History ({history.length})
          </h2>
          <div className="flex gap-2">
            {showClearConfirm ? (
              <>
                <button
                  onClick={() => {
                    clearHistory();
                    setShowClearConfirm(false);
                  }}
                  className="text-xs text-red-600 hover:text-red-800"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setShowClearConfirm(false)}
                  className="text-xs text-zinc-500 hover:text-zinc-700"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                onClick={() => setShowClearConfirm(true)}
                className="text-xs text-zinc-500 hover:text-red-600"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          {history.map((entry) => (
            <div
              key={entry.id}
              className="group flex cursor-pointer items-start gap-3 rounded-lg p-2 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900"
              onClick={() => {
                onSelect(entry.data);
                setIsOpen(false);
              }}
            >
              {entry.imagePreview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={entry.imagePreview}
                  alt=""
                  className="h-10 w-10 rounded object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {entry.data.vendor || "Unknown Vendor"}
                </p>
                <p className="text-xs text-zinc-500">
                  {entry.data.date} &middot; {entry.data.currency}{" "}
                  {entry.data.total.toFixed(2)}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeInvoice(entry.id);
                }}
                className="hidden rounded p-1 text-zinc-400 hover:text-red-600 group-hover:block"
                aria-label="Remove from history"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/20 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
