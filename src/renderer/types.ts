import type { ChatMetrics, ChatRequestPayload, EmbedRequestPayload, ModelListResponse } from '@shared/types';

export interface IOllamaBridgeRenderer {
  list: () => Promise<ModelListResponse>;
  pull: (name: string) => Promise<boolean>;
  chat: (args: ChatRequestPayload) => Promise<boolean>;
  onChatChunk: (cb: (chunk: any) => void) => void;
  onChatDone: (cb: () => void) => void;
  onChatMetrics: (cb: (metrics: ChatMetrics) => void) => void;
  embed: (payload: EmbedRequestPayload) => Promise<any>;
  onPullProgress: (cb: (line: string) => void) => void;
  getBaseURL: () => Promise<string>;
}

declare global {
  interface Window {
    ollama: IOllamaBridgeRenderer;
  }
}


