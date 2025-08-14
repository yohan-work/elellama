import type {
  ChatMetrics,
  ChatRequestPayload,
  EmbedRequestPayload,
  ModelListResponse
} from '../shared/types.js';

export interface IOllamaBridge {
  list: () => Promise<ModelListResponse>;
  pull: (name: string) => Promise<boolean>;
  chat: (args: ChatRequestPayload) => Promise<boolean>;
  onChatChunk: (cb: (chunk: unknown) => void) => () => void;
  onChatDone: (cb: () => void) => () => void;
  onChatMetrics: (cb: (metrics: ChatMetrics) => void) => () => void;
  embed: (payload: EmbedRequestPayload) => Promise<unknown>;
  onPullProgress: (cb: (line: string) => void) => () => void;
  getBaseURL: () => Promise<string>;
  ping: () => Promise<{ ok: boolean; error?: string }>;
}

declare global {
  interface Window {
    ollama: IOllamaBridge;
  }
}
