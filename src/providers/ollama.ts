import { Ollama } from "ollama";
import type { VisionProvider, ConnectionStatus } from "./types";
import { JSON_SCHEMA_DESCRIPTION } from "@/lib/prompt";

export class OllamaProvider implements VisionProvider {
  private readonly client: Ollama;
  private readonly model: string;

  constructor() {
    const host = process.env.OLLAMA_HOST ?? "http://localhost:11434";
    this.client = new Ollama({ host });
    this.model = process.env.OLLAMA_MODEL ?? "qwen2-vl";
  }

  async checkConnection(): Promise<ConnectionStatus> {
    try {
      const models = await this.client.list();
      const hasModel = models.models.some((m) =>
        m.name.startsWith(this.model)
      );

      if (!hasModel) {
        return {
          connected: true,
          provider: "ollama",
          message: `Ollama running but model "${this.model}" not found`,
          details: `Pull it with: ollama pull ${this.model}. Available: ${models.models.map((m) => m.name).join(", ") || "none"}`,
        };
      }

      return {
        connected: true,
        provider: "ollama",
        message: `Connected to Ollama (${this.model})`,
      };
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Unknown error";

      if (msg.includes("ECONNREFUSED") || msg.includes("fetch failed")) {
        return {
          connected: false,
          provider: "ollama",
          message: "Ollama is not running",
          details: "Start it with: ollama serve",
        };
      }

      return {
        connected: false,
        provider: "ollama",
        message: "Cannot reach Ollama",
        details: msg,
      };
    }
  }

  async extract(
    base64Image: string,
    _mimeType: string,
    systemPrompt: string
  ): Promise<string> {
    try {
      const response = await this.client.chat({
        model: this.model,
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          {
            role: "user",
            content: JSON_SCHEMA_DESCRIPTION,
            images: [base64Image],
          },
        ],
      });

      return response.message.content;
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        (error.message.includes("ECONNREFUSED") ||
          error.message.includes("fetch failed"))
      ) {
        throw new Error(
          "Ollama is not running. Start it with: ollama serve"
        );
      }
      if (
        error instanceof Error &&
        error.message.includes("not found")
      ) {
        throw new Error(
          `Model "${this.model}" not found. Pull it with: ollama pull ${this.model}`
        );
      }
      throw error;
    }
  }
}