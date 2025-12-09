"use client";

import type { InvoiceData, LineItem } from "@/schemas/invoice";
import { LineItemRow } from "./LineItemRow";

interface InvoiceReviewProps {
  invoice: InvoiceData;
  onChange: (updated: InvoiceData) => void;
}

export function InvoiceReview({ invoice, onChange }: InvoiceReviewProps) {
  const handleLineItemChange = (index: number, updated: LineItem) => {
    const newItems = invoice.lineItems.map((item, i) =>
      i === index ? updated : item
    );
    const subtotal = newItems.reduce((sum, item) => sum + item.totalPrice, 0);
    const taxAmount = invoice.taxRate ? subtotal * invoice.taxRate : invoice.taxAmount;
    onChange({
      ...invoice,
      lineItems: newItems,
      subtotal,
      taxAmount,
      total: subtotal + taxAmount,
    });
  };

  const handleDeleteRow = (index: number) => {
    if (invoice.lineItems.length <= 1) return;
    const newItems = invoice.lineItems.filter((_, i) => i !== index);
    const subtotal = newItems.reduce((sum, item) => sum + item.totalPrice, 0);
    const taxAmount = invoice.taxRate ? subtotal * invoice.taxRate : invoice.taxAmount;
    onChange({
      ...invoice,
      lineItems: newItems,
      subtotal,
      taxAmount,
      total: subtotal + taxAmount,
    });
  };

  const handleAddRow = () => {
    const newItem: LineItem = {
      description: "",
      quantity: 1,
      unitPrice: 0,
      totalPrice: 0,
    };
    onChange({
      ...invoice,
      lineItems: [...invoice.lineItems, newItem],
    });
  };

  const handleFieldChange = (field: keyof InvoiceData, value: string) => {
    onChange({ ...invoice, [field]: value });
  };

  return (
    <div className="space-y-6">
      {/* Header info */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Vendor
          </label>
          <input
            type="text"
            value={invoice.vendor}
            onChange={(e) => handleFieldChange("vendor", e.target.value)}
            className="mt-1 w-full rounded border border-zinc-200 bg-transparent px-2 py-1.5 text-sm dark:border-zinc-700"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Date
          </label>
          <input
            type="text"
            value={invoice.date}
            onChange={(e) => handleFieldChange("date", e.target.value)}
            className="mt-1 w-full rounded border border-zinc-200 bg-transparent px-2 py-1.5 text-sm dark:border-zinc-700"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Invoice #
          </label>
          <input
            type="text"
            value={invoice.invoiceNumber ?? ""}
            onChange={(e) => handleFieldChange("invoiceNumber", e.target.value)}
            className="mt-1 w-full rounded border border-zinc-200 bg-transparent px-2 py-1.5 text-sm dark:border-zinc-700"
            placeholder="N/A"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Currency
          </label>
          <input
            type="text"
            value={invoice.currency}
            onChange={(e) => handleFieldChange("currency", e.target.value)}
            className="mt-1 w-full rounded border border-zinc-200 bg-transparent px-2 py-1.5 text-sm dark:border-zinc-700"
          />
        </div>
      </div>

      {/* Line items table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-left text-xs font-medium text-zinc-500 dark:border-zinc-700">
              <th className="px-2 py-2">Description</th>
              <th className="px-2 py-2 text-right">Qty</th>
              <th className="px-2 py-2 text-right">Unit Price</th>
              <th className="px-2 py-2 text-right">Total</th>
              <th className="px-2 py-2">Category</th>
              <th className="px-2 py-2 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {invoice.lineItems.map((item, index) => (
              <LineItemRow
                key={index}
                item={item}
                index={index}
                onChange={handleLineItemChange}
                onDelete={handleDeleteRow}
              />
            ))}
          </tbody>
        </table>
      </div>

      <button
        onClick={handleAddRow}
        className="rounded-lg border border-dashed border-zinc-300 px-4 py-2 text-sm text-zinc-500 transition-colors hover:border-zinc-400 hover:text-zinc-700 dark:border-zinc-700 dark:hover:border-zinc-600 dark:hover:text-zinc-300"
      >
        + Add Row
      </button>

      {/* Totals */}
      <div className="flex flex-col items-end gap-1 text-sm">
        <div className="flex gap-8">
          <span className="text-zinc-500">Subtotal</span>
          <span className="w-24 text-right font-medium">
            {invoice.subtotal.toFixed(2)}
          </span>
        </div>
        <div className="flex gap-8">
          <span className="text-zinc-500">
            Tax{invoice.taxRate ? ` (${(invoice.taxRate * 100).toFixed(1)}%)` : ""}
          </span>
          <span className="w-24 text-right font-medium">
            {invoice.taxAmount.toFixed(2)}
          </span>
        </div>
        <div className="flex gap-8 border-t border-zinc-200 pt-1 dark:border-zinc-700">
          <span className="font-medium">Total</span>
          <span className="w-24 text-right font-bold">
            {invoice.total.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}