"use client";

import { useState, useCallback } from "react";
import { UploadZone } from "@/components/UploadZone";
import { InvoiceReview } from "@/components/InvoiceReview";
import { ExportButton } from "@/components/ExportButton";
import { ErrorBanner } from "@/components/ErrorBanner";
import { HistoryPanel } from "@/components/HistoryPanel";
import { ConnectionStatus } from "@/components/ConnectionStatus";
import { extractInvoice } from "@/actions/extract";
import { useInvoiceStore } from "@/stores/invoice-store";
import type { InvoiceData } from "@/schemas/invoice";
import type { ProviderName } from "@/providers/types";

export default function Home() {
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<{ message: string; suggestion?: string } | null>(null);
  const [provider, setProvider] = useState<ProviderName>("claude");
  const [isConnected, setIsConnected] = useState(false);
  const addInvoice = useInvoiceStore((s) => s.addInvoice);

  const handleUpload = useCallback(
    async (base64: string, mimeType: string, preview: string) => {
      setIsLoading(true);
      setError(null);
      setInvoice(null);

      const result = await extractInvoice(base64, mimeType, provider);

      if (result.success) {
        setInvoice(result.data);
        addInvoice(result.data, preview);
      } else {
        setError({ message: result.error, suggestion: result.suggestion });
      }

      setIsLoading(false);
    },
    [provider, addInvoice]
  );

  const handleHistorySelect = useCallback((data: InvoiceData) => {
    setInvoice(data);
    setError(null);
  }, []);

  const handleConnectionChange = useCallback((connected: boolean) => {
    setIsConnected(connected);
  }, []);

  return (
    <div className="flex min-h-full">
      <HistoryPanel onSelect={handleHistorySelect} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight">Invoice Snap</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Upload a receipt or invoice photo, review the extracted data, and export to CSV
          </p>
        </header>

        {/* Provider selector */}
        <div className="mb-6 space-y-2">
          <div className="flex items-center gap-3">
            <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Provider
            </label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as ProviderName)}
              className="rounded border border-zinc-200 bg-transparent px-2 py-1 text-sm dark:border-zinc-700"
            >
              <option value="claude">Claude (Cloud)</option>
              <option value="ollama">Ollama (Local)</option>
            </select>
          </div>
          <ConnectionStatus provider={provider} onStatusChange={handleConnectionChange} />
        </div>

        <div className="space-y-8">
          <UploadZone
            onUpload={handleUpload}
            isLoading={isLoading}
            disabled={!isConnected}
          />

          {error && (
            <ErrorBanner
              message={error.message}
              suggestion={error.suggestion}
              onDismiss={() => setError(null)}
            />
          )}

          {invoice && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Extracted Data</h2>
                <ExportButton invoice={invoice} />
              </div>
              <InvoiceReview invoice={invoice} onChange={setInvoice} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
