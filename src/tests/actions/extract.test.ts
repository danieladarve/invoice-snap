import { describe, it, expect, vi, beforeEach } from "vitest";

const mockExtract = vi.fn();

vi.mock("@/providers/claude", () => {
  return {
    ClaudeProvider: class {
      extract = mockExtract;
      checkConnection = vi.fn();
    },
  };
});

vi.mock("@/providers/ollama", () => {
  return {
    OllamaProvider: class {
      extract = mockExtract;
      checkConnection = vi.fn();
    },
  };
});

import { extractInvoice } from "@/actions/extract";

const validResponse = JSON.stringify({
  vendor: "Test Store",
  date: "2024-03-15",
  currency: "USD",
  lineItems: [
    { description: "Item 1", quantity: 1, unitPrice: 10.0, totalPrice: 10.0 },
  ],
  subtotal: 10.0,
  taxAmount: 1.0,
  total: 11.0,
});

beforeEach(() => {
  mockExtract.mockReset();
});

describe("extractInvoice", () => {
  it("returns ExtractionResult on valid response", async () => {
    mockExtract.mockResolvedValue(validResponse);

    const result = await extractInvoice("base64data", "image/jpeg", "claude");

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.vendor).toBe("Test Store");
      expect(result.data.total).toBe(11.0);
    }
  });

  it("returns ExtractionError on provider failure", async () => {
    mockExtract.mockRejectedValue(new Error("API key not configured"));

    const result = await extractInvoice("base64data", "image/jpeg", "claude");

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("API key");
    }
  });

  it("handles markdown-wrapped JSON responses", async () => {
    const wrappedResponse = "```json\n" + validResponse + "\n```";
    mockExtract.mockResolvedValue(wrappedResponse);

    const result = await extractInvoice("base64data", "image/jpeg", "claude");
    expect(result.success).toBe(true);
  });

  it("returns error on invalid JSON", async () => {
    mockExtract.mockResolvedValue("not json at all");

    const result = await extractInvoice("base64data", "image/jpeg", "claude");
    expect(result.success).toBe(false);
  });

  it("retries on validation failure", async () => {
    const invalidResponse = JSON.stringify({ vendor: "Test" });
    mockExtract
      .mockResolvedValueOnce(invalidResponse)
      .mockResolvedValueOnce(validResponse);

    const result = await extractInvoice("base64data", "image/jpeg", "claude");

    expect(result.success).toBe(true);
    expect(mockExtract).toHaveBeenCalledTimes(2);
    if (result.success) {
      expect(result.confidence).toBe(0.7);
    }
  });
});
