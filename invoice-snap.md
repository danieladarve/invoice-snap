# Invoice Snap

## Overview

Invoice Snap is a small web app that lets users photograph or upload receipts and invoices, extracts line items using AI vision models, and exports the structured data as CSV files compatible with accounting software like QuickBooks, Xero, and Wave. Supports cloud models (Claude vision API) and local models (Qwen2-VL, LLaVA via Ollama) so you can process sensitive financial documents without sending them to a third party. The goal is a zero-friction workflow: snap a photo, review the extracted data, fix any errors, and download a CSV. No accounts, no subscriptions - just a single-page app with optional local storage for history.

## Tech Stack

- **Next.js 15 (App Router)** - Full-stack React framework, server actions for API calls
- **TypeScript 5.x** - Type safety throughout
- **Tailwind CSS 4** - Utility-first styling
- **Anthropic Claude API** (`@anthropic-ai/sdk`) - Cloud vision model for receipt/invoice parsing
- **Ollama** (`ollama` npm package) - Local model runner for Qwen2-VL, LLaVA, and other vision-capable models
- **Zod** - Schema validation for extracted data
- **Papaparse** - CSV generation on the client
- **React Dropzone** (`react-dropzone`) - File upload with drag-and-drop
- **Zustand** - Lightweight client state for invoice history
- **Vitest + React Testing Library** - Unit and component testing
- **Playwright** - E2E testing

## Architecture

```
Browser (Next.js App Router)
  |
  |  Upload image (drag-drop or camera)
  v
Server Action: /actions/extract.ts
  |
  |  Route to selected provider
  |
  ├──► Claude Vision API (cloud, requires ANTHROPIC_API_KEY)
  |
  └──► Ollama (local, requires Ollama running on localhost:11434)
       Models: qwen2-vl, llava, bakllava
  |
  |  Returns structured JSON (line items, totals, vendor, date)
  v
Server Action validates with Zod, returns to client
  |
  v
Client: Review/Edit UI (data table with inline editing)
  |
  v
Client: CSV Export (Papaparse generates file, triggers download)
```

No database. Invoice data lives in the browser's `localStorage` via Zustand persist middleware. The server is stateless - it proxies images to the selected AI provider and returns structured data. Users pick their provider in settings: Claude for best accuracy, or Ollama for privacy and zero API costs.

## Step-by-step Build Instructions

### 1. Project Setup

```bash
npx create-next-app@latest invoice-snap --typescript --tailwind --app --src-dir --no-import-alias
cd invoice-snap
```

Install additional dependencies:

```bash
npm install @anthropic-ai/sdk ollama zod papaparse react-dropzone zustand
npm install --save-dev @types/papaparse vitest @vitejs/plugin-react @testing-library/react @testing-library/jest-dom jsdom playwright @playwright/test
```

Create the directory structure inside `src/`:

```
src/
  app/
    layout.tsx          # Root layout with Tailwind, meta tags
    page.tsx            # Main page: upload -> review -> export flow
    globals.css         # Tailwind directives and custom styles
  actions/
    extract.ts          # Server action: route to selected provider, return data
  providers/
    types.ts            # Shared provider interface
    claude.ts           # Claude vision API provider
    ollama.ts           # Ollama local model provider
  components/
    UploadZone.tsx      # Drag-drop / camera upload area
    InvoiceReview.tsx   # Data table showing extracted line items
    LineItemRow.tsx     # Single editable row in the review table
    ExportButton.tsx    # CSV download trigger
    HistoryPanel.tsx    # Sidebar showing past extractions from localStorage
    ErrorBanner.tsx     # Error display component
  schemas/
    invoice.ts          # Zod schemas for invoice data
  stores/
    invoice-store.ts    # Zustand store with persist middleware
  lib/
    csv.ts              # CSV generation wrapper around Papaparse
    image.ts            # Image compression and base64 encoding
    prompt.ts           # Claude system prompt and user prompt templates
  tests/
    components/         # Component unit tests
    actions/            # Server action tests
    e2e/                # Playwright tests
    fixtures/           # Sample receipt images and expected outputs
```

Configure Vitest in `vitest.config.ts`:

```typescript
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/tests/setup.ts"],
    include: ["src/tests/**/*.test.{ts,tsx}"],
  },
});
```

### 2. Core Data Model / Types

Define in `src/schemas/invoice.ts`:

```typescript
import { z } from "zod";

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
  date: z.string(), // ISO 8601 date string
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
```

### 3. Feature Implementation

#### 3a. Image Upload Component (`src/components/UploadZone.tsx`)

- Use `react-dropzone` with `accept: { "image/*": [".png", ".jpg", ".jpeg", ".webp", ".heic"] }`.
- Max file size: 10 MB. Show error if exceeded.
- On drop, compress the image to max 1920px wide using a canvas element (implement in `src/lib/image.ts`).
- Convert to base64 data URL.
- Show a thumbnail preview of the uploaded image.
- Include a "Use Camera" button that opens `<input type="file" capture="environment">` for mobile.
- Call the `extractInvoice` server action on upload.
- Show a loading skeleton while waiting for Claude's response.

#### 3b. Image Processing Utility (`src/lib/image.ts`)

Export two functions:

```typescript
export async function compressImage(file: File, maxWidth?: number): Promise<Blob>;
export function blobToBase64(blob: Blob): Promise<string>;
```

`compressImage` draws the image on an offscreen canvas, scales it down if wider than `maxWidth` (default 1920), and exports as JPEG at 85% quality. This keeps API payload sizes reasonable.

#### 3c. Claude Prompt (`src/lib/prompt.ts`)

Export the system prompt and a function to build the user message:

```typescript
export const SYSTEM_PROMPT = `You are an expert at reading receipts and invoices from photographs.
Extract all line items, totals, tax, vendor name, date, and invoice number.
Return ONLY valid JSON matching the schema provided. No markdown, no explanation.
If a field is not visible or legible, omit it rather than guessing.
For currency, detect from symbols or text. Default to USD if ambiguous.`;

export function buildUserMessage(base64Image: string, mimeType: string): MessageParam;
```

The user message should include the base64 image as an `image` content block and a text block containing the Zod schema description as a JSON Schema for Claude to follow.

#### 3d. Provider Interface (`src/providers/types.ts`)

```typescript
export type ProviderName = "claude" | "ollama";

export interface VisionProvider {
  extract(base64Image: string, mimeType: string, systemPrompt: string): Promise<string>;
}
```

#### 3e. Claude Provider (`src/providers/claude.ts`)

- Instantiate `new Anthropic()` (reads `ANTHROPIC_API_KEY` from env).
- Call `client.messages.create` with `model: "claude-sonnet-4-20250514"`, `max_tokens: 4096`, the system prompt, and the image as a base64 content block.
- Return the raw text response.

#### 3f. Ollama Provider (`src/providers/ollama.ts`)

- Use the `ollama` npm package (`npm install ollama`).
- Call `ollama.chat` with `model: "qwen2-vl"` (or user-configured model), the system prompt, and the image as a base64-encoded image message.
- Ollama must be running locally on `http://localhost:11434`. The provider should check connectivity and return a clear error if Ollama is not reachable.
- Return the raw text response.
- Supported models: `qwen2-vl`, `llava`, `bakllava`. The model name is configurable via environment variable `OLLAMA_MODEL`.

#### 3g. Server Action (`src/actions/extract.ts`)

```typescript
"use server";

import { InvoiceDataSchema, type ExtractionResult, type ExtractionError } from "@/schemas/invoice";
import { SYSTEM_PROMPT } from "@/lib/prompt";
import type { ProviderName } from "@/providers/types";

export async function extractInvoice(
  base64Image: string,
  mimeType: string,
  provider?: ProviderName
): Promise<ExtractionResult | ExtractionError>;
```

Implementation:
- Read the provider from the `provider` argument, falling back to `VISION_PROVIDER` env var, falling back to `"claude"`.
- Instantiate the correct provider (`claude.ts` or `ollama.ts`).
- Call `provider.extract()` with the image and system prompt.
- Parse the response text as JSON.
- Validate with `InvoiceDataSchema.safeParse()`.
- If validation fails, make one retry: send the invalid JSON back to the provider with the validation errors and ask it to fix.
- Return `ExtractionResult` on success or `ExtractionError` on failure.
- Wrap everything in try/catch; never throw to the client.

#### 3e. Review Table (`src/components/InvoiceReview.tsx`)

- Receives `InvoiceData` as props.
- Renders a table with columns: Description, Qty, Unit Price, Total, Category.
- Each cell is editable via inline `<input>` fields.
- Editing a cell updates the parent state immutably (create new objects, never mutate).
- Recalculate subtotal and total automatically when line items change.
- Show vendor, date, invoice number, tax, and total in a header section above the table.
- Include "Add Row" and "Delete Row" buttons.

#### 3f. CSV Export (`src/lib/csv.ts` and `src/components/ExportButton.tsx`)

In `src/lib/csv.ts`:

```typescript
import Papa from "papaparse";
import type { InvoiceData } from "@/schemas/invoice";

export function invoiceToCSV(invoice: InvoiceData): string;
```

Generate a CSV with columns: `Date, Vendor, Description, Quantity, Unit Price, Total, Tax, Category`. One row per line item. Include a summary row at the bottom with totals.

In `ExportButton.tsx`: trigger a download by creating a Blob and `URL.createObjectURL`.

File name format: `invoice-{vendor}-{date}.csv` (slugified).

#### 3g. History Store (`src/stores/invoice-store.ts`)

```typescript
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface InvoiceStore {
  readonly history: ReadonlyArray<{
    readonly id: string;
    readonly data: InvoiceData;
    readonly imagePreview: string; // thumbnail data URL
    readonly createdAt: string;
  }>;
  addInvoice: (data: InvoiceData, imagePreview: string) => void;
  removeInvoice: (id: string) => void;
  clearHistory: () => void;
}
```

Use `persist` middleware with `localStorage` as the storage backend. Limit history to the last 50 entries to keep storage usage reasonable.

#### 3h. History Panel (`src/components/HistoryPanel.tsx`)

- Collapsible sidebar on the left (hidden on mobile by default).
- Shows thumbnail, vendor, date, and total for each past extraction.
- Click to reload that extraction into the review table.
- "Clear All" button with confirmation dialog.

### 4. External Integrations

**Anthropic API Key (for Claude provider):**
- Environment variable: `ANTHROPIC_API_KEY`
- Add to `.env.local` for development: `ANTHROPIC_API_KEY=sk-ant-...`
- Add to Vercel environment variables for production.
- Only required if using the Claude provider. Validated at call time; returns a clear `ExtractionError` if missing.

**Ollama (for local provider):**
- Install Ollama: `curl -fsSL https://ollama.com/install.sh | sh`
- Pull a vision model: `ollama pull qwen2-vl` or `ollama pull llava`
- Ollama runs on `http://localhost:11434` by default. Override with `OLLAMA_HOST` env var.
- No API key needed. No data leaves your machine.

**Provider selection env vars:**

| Variable | Required | Description |
|----------|----------|-------------|
| `VISION_PROVIDER` | No | `claude` or `ollama` (default: `claude`) |
| `ANTHROPIC_API_KEY` | If using Claude | Claude API key |
| `OLLAMA_HOST` | No | Ollama server URL (default: `http://localhost:11434`) |
| `OLLAMA_MODEL` | No | Which Ollama model to use (default: `qwen2-vl`) |

**No other external services.** No database, no auth, no file storage.

### 5. Testing Strategy

**Unit tests (Vitest + React Testing Library):**

- `tests/components/UploadZone.test.tsx`: Verify file drop triggers callback, rejects oversized files, shows preview.
- `tests/components/InvoiceReview.test.tsx`: Verify table renders line items, inline editing updates state immutably, totals recalculate.
- `tests/components/ExportButton.test.tsx`: Verify CSV download is triggered with correct content.
- `tests/actions/extract.test.ts`: Mock `Anthropic` client. Verify valid image returns `ExtractionResult`. Verify invalid Claude response triggers retry. Verify missing API key returns `ExtractionError`.
- `tests/lib/csv.test.ts`: Verify CSV output matches expected format for sample invoice data.

**E2E tests (Playwright):**

- `tests/e2e/upload-flow.spec.ts`: Upload a fixture receipt image, wait for extraction, verify review table appears with line items, click export, verify CSV file downloads.
- Mock the Claude API in E2E tests using Next.js API route mocking or intercept with Playwright's `page.route()`.

**Coverage target:** 80%+ across `src/` excluding `app/layout.tsx` and `globals.css`.

Run: `npx vitest run --coverage` and `npx playwright test`

### 6. Deployment

**Deploy to Vercel:**

```bash
npm install -g vercel
vercel
```

The project is standard Next.js App Router - zero config needed on Vercel.

**Environment variables in Vercel dashboard:**

| Variable | Required | Description |
|----------|----------|-------------|
| `VISION_PROVIDER` | No | `claude` or `ollama` (default: `claude`) |
| `ANTHROPIC_API_KEY` | If using Claude | Claude API key for vision extraction |
| `OLLAMA_HOST` | No | Ollama server URL (default: `http://localhost:11434`) |
| `OLLAMA_MODEL` | No | Ollama vision model (default: `qwen2-vl`) |

**Custom domain (optional):** Configure in Vercel dashboard.

**Performance considerations:**
- Images are compressed client-side before upload, so server action payloads stay under 2 MB.
- Server actions have a default 60s timeout on Vercel's Hobby plan. Claude vision calls typically take 5-15 seconds.
- No database means no cold-start connection delays.

## Acceptance Criteria

- Uploading a clear photo of a receipt extracts at least the vendor name, date, and one line item.
- Uploading a multi-line invoice extracts all visible line items with correct quantities and prices.
- The review table allows inline editing of every extracted field.
- Changing a line item quantity or price recalculates the subtotal and total.
- Clicking "Export CSV" downloads a valid CSV file that opens correctly in Excel and Google Sheets.
- Past extractions appear in the history panel and persist across browser sessions.
- Uploading a blurry or unreadable image shows a user-friendly error message, not a crash.
- The app is fully responsive: usable on mobile (camera upload) and desktop (drag-drop).
- All unit tests pass and coverage is at or above 80%.
- E2E test for the full upload-to-export flow passes.
- Switching `VISION_PROVIDER=ollama` with Ollama running locally processes receipts without any cloud API calls.
- The Ollama provider returns a clear error if Ollama is not running or the model is not pulled.
- Deploys to Vercel with zero configuration beyond the API key (Ollama provider is for local/self-hosted use only).

## Estimated Build Time

5-7 hours with AI-assisted development. Breakdown:
- Project setup, Tailwind config, layout: 30 minutes
- Schemas and types: 20 minutes
- Image upload and compression: 45 minutes
- Claude integration (prompt, server action, retry): 1 hour
- Review table with inline editing: 1.5 hours
- CSV export: 30 minutes
- History store and panel: 45 minutes
- Tests (unit + E2E): 1.5 hours
- Styling polish and mobile responsiveness: 30 minutes
