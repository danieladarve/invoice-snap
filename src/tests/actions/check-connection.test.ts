import { describe, it, expect, vi, beforeEach } from "vitest";

const mockCheckConnection = vi.fn();

vi.mock("@/providers/claude", () => ({
  ClaudeProvider: class {
    checkConnection = mockCheckConnection;
  },
}));

vi.mock("@/providers/ollama", () => ({
  OllamaProvider: class {
    checkConnection = mockCheckConnection;
  },
}));

import { checkProviderConnection } from "@/actions/check-connection";

beforeEach(() => {
  mockCheckConnection.mockReset();
});

describe("checkProviderConnection", () => {
  it("returns connected status for claude", async () => {
    mockCheckConnection.mockResolvedValue({
      connected: true,
      provider: "claude",
      message: "Connected to Claude API",
    });

    const result = await checkProviderConnection("claude");

    expect(result.connected).toBe(true);
    expect(result.provider).toBe("claude");
  });

  it("returns disconnected status when provider fails", async () => {
    mockCheckConnection.mockResolvedValue({
      connected: false,
      provider: "ollama",
      message: "Ollama is not running",
      details: "Start it with: ollama serve",
    });

    const result = await checkProviderConnection("ollama");

    expect(result.connected).toBe(false);
    expect(result.message).toContain("not running");
    expect(result.details).toContain("ollama serve");
  });

  it("handles unexpected errors gracefully", async () => {
    mockCheckConnection.mockRejectedValue(new Error("Network timeout"));

    const result = await checkProviderConnection("claude");

    expect(result.connected).toBe(false);
    expect(result.message).toBe("Connection check failed");
    expect(result.details).toContain("Network timeout");
  });
});
