import Papa from "papaparse";
import type { InvoiceData } from "@/schemas/invoice";

interface CsvRow {
  Date: string;
  Vendor: string;
  Description: string;
  Quantity: number | string;
  "Unit Price": number | string;
  Total: number | string;
  Tax: string;
  Category: string;
}

export function invoiceToCSV(invoice: InvoiceData): string {
  const rows: CsvRow[] = invoice.lineItems.map((item) => ({
    Date: invoice.date,
    Vendor: invoice.vendor,
    Description: item.description,
    Quantity: item.quantity,
    "Unit Price": item.unitPrice,
    Total: item.totalPrice,
    Tax: "",
    Category: item.category ?? "",
  }));

  rows.push({
    Date: "",
    Vendor: "",
    Description: "Subtotal",
    Quantity: "",
    "Unit Price": "",
    Total: invoice.subtotal,
    Tax: "",
    Category: "",
  });

  rows.push({
    Date: "",
    Vendor: "",
    Description: "Tax",
    Quantity: "",
    "Unit Price": "",
    Total: invoice.taxAmount,
    Tax: invoice.taxRate ? `${(invoice.taxRate * 100).toFixed(1)}%` : "",
    Category: "",
  });

  rows.push({
    Date: "",
    Vendor: "",
    Description: "Total",
    Quantity: "",
    "Unit Price": "",
    Total: invoice.total,
    Tax: "",
    Category: "",
  });

  return Papa.unparse(rows);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function generateFilename(invoice: InvoiceData): string {
  const vendor = slugify(invoice.vendor || "unknown");
  const date = invoice.date || "no-date";
  return `invoice-${vendor}-${date}.csv`;
}