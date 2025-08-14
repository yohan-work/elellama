// Shared types used across main, preload, and renderer

export type ChatRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatRequestPayload {
  model: string;
  messages: ChatMessage[];
}

export interface ChatChunk {
  message?: { content?: string };
  done?: boolean;
}

export interface ChatMetrics {
  firstTokenLatencyMs: number;
  totalElapsedMs: number;
  outputTokenCount: number;
  tokensPerSecond: number;
}

export interface EmbedRequestPayload {
  model: string; // e.g., "nomic-embed-text"
  input: string;
}

export interface EmbedResponse {
  embeddings: number[] | number[][]; // Ollama returns { embeddings: number[] } for single prompt
}

export interface ModelTag {
  name: string; // e.g., "llama3:latest"
}

export interface ModelListResponse {
  models: ModelTag[];
}


