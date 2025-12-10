"use server";

import type { ProviderName, ConnectionStatus } from "@/providers/types";
import { ClaudeProvider } from "@/providers/claude";
import { OllamaProvider } from "@/providers/ollama";

export async function checkProviderConnection(
  provider: ProviderName
): Promise<ConnectionStatus> {
  try {
    switch (provider) {
      case "claude":
        return await new ClaudeProvider().checkConnection();
      case "ollama":
        return await new OllamaProvider().checkConnection();
    }
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    return {
      connected: false,
      provider,
      message: "Connection check failed",
      details: message,
    };
  }
}
