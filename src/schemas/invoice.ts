import { z } from "zod/v4";

export const LineItemSchema = z.object({
  description: z.string().min(1),
  quantity: z.number().positive(),
  unitPrice: z.number().nonnegative(),
  totalPrice: z.number().nonnegative(),
  category: z.string().optional(),
});

export const InvoiceDataSchema = z.object({
  vendor: z.string(),
  invoiceNumber: z.string().optional(),
  date: z.string(),
  currency: z.string().default("USD"),
  lineItems: z.array(LineItemSchema).min(1),
  subtotal: z.number().nonnegative(),
  taxAmount: z.number().nonnegative(),
  taxRate: z.number().nonnegative().optional(),
  total: z.number().nonnegative(),
  paymentMethod: z.string().optional(),
  notes: z.string().optional(),
});

export const ExtractionResultSchema = z.object({
  success: z.literal(true),
  data: InvoiceDataSchema,
  confidence: z.number().min(0).max(1),
});

export const ExtractionErrorSchema = z.object({
  success: z.literal(false),
  error: z.string(),
  suggestion: z.string().optional(),
});

export type LineItem = z.infer<typeof LineItemSchema>;
export type InvoiceData = z.infer<typeof InvoiceDataSchema>;
export type ExtractionResult = z.infer<typeof ExtractionResultSchema>;
export type ExtractionError = z.infer<typeof ExtractionErrorSchema>;