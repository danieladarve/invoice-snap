import Anthropic from "@anthropic-ai/sdk";
import type { VisionProvider, ConnectionStatus } from "./types";
import { JSON_SCHEMA_DESCRIPTION } from "@/lib/prompt";

export class ClaudeProvider implements VisionProvider {
  private readonly client: Anthropic;

  constructor() {
    this.client = new Anthropic();
  }

  async checkConnection(): Promise<ConnectionStatus> {
    if (!process.env.ANTHROPIC_API_KEY) {
      return {
        connected: false,
        provider: "claude",
        message: "API key not configured",
        details: "Set ANTHROPIC_API_KEY in your .env.local file",
      };
    }

    try {
      await this.client.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 10,
        messages: [{ role: "user", content: "ping" }],
      });

      return {
        connected: true,
        provider: "claude",
        message: "Connected to Claude API",
      };
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Unknown error";

      if (msg.includes("401") || msg.includes("authentication")) {
        return {
          connected: false,
          provider: "claude",
          message: "Invalid API key",
          details: "Check your ANTHROPIC_API_KEY is correct",
        };
      }

      return {
        connected: false,
        provider: "claude",
        message: "Cannot reach Claude API",
        details: msg,
      };
    }
  }

  async extract(
    base64Image: string,
    mimeType: string,
    systemPrompt: string
  ): Promise<string> {
    const mediaType = mimeType as
      | "image/jpeg"
      | "image/png"
      | "image/gif"
      | "image/webp";

    const response = await this.client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mediaType,
                data: base64Image,
              },
            },
            {
              type: "text",
              text: JSON_SCHEMA_DESCRIPTION,
            },
          ],
        },
      ],
    });

    const textBlock = response.content.find((block) => block.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      throw new Error("No text response from Claude");
    }

    return textBlock.text;
  }
}