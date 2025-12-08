"use client";

import type { LineItem } from "@/schemas/invoice";

interface LineItemRowProps {
  item: LineItem;
  index: number;
  onChange: (index: number, updated: LineItem) => void;
  onDelete: (index: number) => void;
}

export function LineItemRow({ item, index, onChange, onDelete }: LineItemRowProps) {
  const handleChange = (field: keyof LineItem, value: string) => {
    const numericFields = ["quantity", "unitPrice", "totalPrice"];
    const updated: LineItem = {
      ...item,
      [field]: numericFields.includes(field) ? parseFloat(value) || 0 : value,
    };
    onChange(index, updated);
  };

  return (
    <tr className="border-b border-zinc-100 dark:border-zinc-800">
      <td className="px-2 py-1.5">
        <input
          type="text"
          value={item.description}
          onChange={(e) => handleChange("description", e.target.value)}
          className="w-full rounded border border-zinc-200 bg-transparent px-2 py-1 text-sm dark:border-zinc-700"
        />
      </td>
      <td className="px-2 py-1.5">
        <input
          type="number"
          value={item.quantity}
          onChange={(e) => handleChange("quantity", e.target.value)}
          className="w-20 rounded border border-zinc-200 bg-transparent px-2 py-1 text-right text-sm dark:border-zinc-700"
          step="any"
        />
      </td>
      <td className="px-2 py-1.5">
        <input
          type="number"
          value={item.unitPrice}
          onChange={(e) => handleChange("unitPrice", e.target.value)}
          className="w-24 rounded border border-zinc-200 bg-transparent px-2 py-1 text-right text-sm dark:border-zinc-700"
          step="0.01"
        />
      </td>
      <td className="px-2 py-1.5">
        <input
          type="number"
          value={item.totalPrice}
          onChange={(e) => handleChange("totalPrice", e.target.value)}
          className="w-24 rounded border border-zinc-200 bg-transparent px-2 py-1 text-right text-sm dark:border-zinc-700"
          step="0.01"
        />
      </td>
      <td className="px-2 py-1.5">
        <input
          type="text"
          value={item.category ?? ""}
          onChange={(e) => handleChange("category", e.target.value)}
          className="w-28 rounded border border-zinc-200 bg-transparent px-2 py-1 text-sm dark:border-zinc-700"
          placeholder="Optional"
        />
      </td>
      <td className="px-2 py-1.5">
        <button
          onClick={() => onDelete(index)}
          className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950"
          aria-label={`Delete row ${index + 1}`}
        >
          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </td>
    </tr>
  );
}