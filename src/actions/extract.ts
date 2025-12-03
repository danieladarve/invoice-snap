"use server";

import { InvoiceDataSchema } from "@/schemas/invoice";
import type { ExtractionResult, ExtractionError } from "@/schemas/invoice";
import { SYSTEM_PROMPT } from "@/lib/prompt";
import type { ProviderName, VisionProvider } from "@/providers/types";
import { ClaudeProvider } from "@/providers/claude";
import { OllamaProvider } from "@/providers/ollama";

function getProvider(name: ProviderName): VisionProvider {
  switch (name) {
    case "claude":
      return new ClaudeProvider();
    case "ollama":
      return new OllamaProvider();
  }
}

function parseJsonResponse(text: string): unknown {
  const cleaned = text
    .replace(/```json\s*/g, "")
    .replace(/```\s*/g, "")
    .trim();
  return JSON.parse(cleaned);
}

export async function extractInvoice(
  base64Image: string,
  mimeType: string,
  provider?: ProviderName
): Promise<ExtractionResult | ExtractionError> {
  try {
    const providerName: ProviderName =
      provider ??
      (process.env.VISION_PROVIDER as ProviderName | undefined) ??
      "claude";

    const visionProvider = getProvider(providerName);
    const rawResponse = await visionProvider.extract(
      base64Image,
      mimeType,
      SYSTEM_PROMPT
    );

    const parsed = parseJsonResponse(rawResponse);
    const result = InvoiceDataSchema.safeParse(parsed);

    if (result.success) {
      return {
        success: true,
        data: result.data,
        confidence: 0.9,
      };
    }

    // Retry: send validation errors back to provider
    const errorMessage = JSON.stringify(result.error.issues, null, 2);
    const retryPrompt = `The previous JSON response had validation errors:\n${errorMessage}\n\nOriginal response:\n${rawResponse}\n\nPlease fix the JSON and return only valid JSON.`;

    const retryResponse = await visionProvider.extract(
      base64Image,
      mimeType,
      `${SYSTEM_PROMPT}\n\n${retryPrompt}`
    );

    const retryParsed = parseJsonResponse(retryResponse);
    const retryResult = InvoiceDataSchema.safeParse(retryParsed);

    if (retryResult.success) {
      return {
        success: true,
        data: retryResult.data,
        confidence: 0.7,
      };
    }

    return {
      success: false,
      error: "Failed to extract valid invoice data after retry",
      suggestion: "Try uploading a clearer image",
    };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";

    if (message.includes("API key")) {
      return {
        success: false,
        error: "API key not configured",
        suggestion:
          "Set ANTHROPIC_API_KEY in your environment variables, or switch to Ollama for local processing",
      };
    }

    return {
      success: false,
      error: message,
      suggestion: "Check your connection and try again",
    };
  }
}
