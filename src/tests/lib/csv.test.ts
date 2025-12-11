import { describe, it, expect } from "vitest";
import { invoiceToCSV, slugify, generateFilename } from "@/lib/csv";
import type { InvoiceData } from "@/schemas/invoice";

const sampleInvoice: InvoiceData = {
  vendor: "Coffee Shop",
  date: "2024-03-15",
  currency: "USD",
  lineItems: [
    { description: "Latte", quantity: 2, unitPrice: 4.5, totalPrice: 9.0 },
    {
      description: "Croissant",
      quantity: 1,
      unitPrice: 3.0,
      totalPrice: 3.0,
      category: "Food",
    },
  ],
  subtotal: 12.0,
  taxAmount: 1.2,
  taxRate: 0.1,
  total: 13.2,
};

describe("invoiceToCSV", () => {
  it("generates CSV with correct headers", () => {
    const csv = invoiceToCSV(sampleInvoice);
    const firstLine = csv.split("\n")[0];
    expect(firstLine).toContain("Date");
    expect(firstLine).toContain("Vendor");
    expect(firstLine).toContain("Description");
    expect(firstLine).toContain("Quantity");
    expect(firstLine).toContain("Unit Price");
    expect(firstLine).toContain("Total");
  });

  it("includes line items", () => {
    const csv = invoiceToCSV(sampleInvoice);
    expect(csv).toContain("Latte");
    expect(csv).toContain("Croissant");
  });

  it("includes summary rows", () => {
    const csv = invoiceToCSV(sampleInvoice);
    expect(csv).toContain("Subtotal");
    expect(csv).toContain("Tax");
    expect(csv).toContain("Total");
  });

  it("includes tax rate when present", () => {
    const csv = invoiceToCSV(sampleInvoice);
    expect(csv).toContain("10.0%");
  });
});

describe("slugify", () => {
  it("lowercases and replaces spaces", () => {
    expect(slugify("Coffee Shop")).toBe("coffee-shop");
  });

  it("removes special characters", () => {
    expect(slugify("Joe's Diner!")).toBe("joe-s-diner");
  });
});

describe("generateFilename", () => {
  it("creates filename with vendor and date", () => {
    expect(generateFilename(sampleInvoice)).toBe(
      "invoice-coffee-shop-2024-03-15.csv"
    );
  });
});
