export const SYSTEM_PROMPT = `You are an expert at reading receipts and invoices from photographs.
Extract all line items, totals, tax, vendor name, date, and invoice number.
Return ONLY valid JSON matching the schema provided. No markdown, no explanation.
If a field is not visible or legible, omit it rather than guessing.
For currency, detect from symbols or text. Default to USD if ambiguous.`;

export const JSON_SCHEMA_DESCRIPTION = `Return JSON matching this exact structure:
{
  "vendor": "string",
  "invoiceNumber": "string (optional)",
  "date": "string (ISO 8601, e.g. 2024-03-15)",
  "currency": "string (e.g. USD, EUR)",
  "lineItems": [
    {
      "description": "string",
      "quantity": number,
      "unitPrice": number,
      "totalPrice": number,
      "category": "string (optional)"
    }
  ],
  "subtotal": number,
  "taxAmount": number,
  "taxRate": number (optional, as decimal e.g. 0.1 for 10%),
  "total": number,
  "paymentMethod": "string (optional)",
  "notes": "string (optional)"
}`;