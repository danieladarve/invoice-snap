export type ProviderName = "claude" | "ollama";

export interface ConnectionStatus {
  readonly connected: boolean;
  readonly provider: ProviderName;
  readonly message: string;
  readonly details?: string;
}

export interface VisionProvider {
  checkConnection(): Promise<ConnectionStatus>;
  extract(
    base64Image: string,
    mimeType: string,
    systemPrompt: string
  ): Promise<string>;
}