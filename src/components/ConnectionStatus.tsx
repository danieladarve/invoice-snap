"use client";

import { useCallback, useEffect, useState } from "react";
import { checkProviderConnection } from "@/actions/check-connection";
import type { ProviderName, ConnectionStatus as Status } from "@/providers/types";

interface ConnectionStatusProps {
  provider: ProviderName;
  onStatusChange: (connected: boolean) => void;
}

export function ConnectionStatus({ provider, onStatusChange }: ConnectionStatusProps) {
  const [status, setStatus] = useState<Status | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const runCheck = useCallback(async () => {
    setIsChecking(true);
    setStatus(null);
    onStatusChange(false);
    const result = await checkProviderConnection(provider);
    setStatus(result);
    onStatusChange(result.connected);
    setIsChecking(false);
  }, [provider, onStatusChange]);

  useEffect(() => {
    runCheck();
  }, [runCheck]);

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={runCheck}
        disabled={isChecking}
        className="inline-flex items-center gap-1.5 rounded border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-900"
      >
        {isChecking ? (
          <>
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-600" />
            Checking...
          </>
        ) : (
          "Test Connection"
        )}
      </button>

      {status && (
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              status.connected ? "bg-green-500" : "bg-red-500"
            }`}
          />
          <span
            className={`text-xs ${
              status.connected
                ? "text-green-700 dark:text-green-400"
                : "text-red-700 dark:text-red-400"
            }`}
          >
            {status.message}
          </span>
          {status.details && (
            <span className="text-xs text-zinc-400" title={status.details}>
              — {status.details}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
