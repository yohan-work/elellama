// Preload must be CommonJS-compatible. Avoid ESM-only syntax in NodeNext environment.
import { contextBridge, ipcRenderer } from 'electron';
import type { IOllamaBridge } from './types';

const api: IOllamaBridge = {
  list: () => ipcRenderer.invoke('ollama:list'),
  pull: (name: string) => ipcRenderer.invoke('ollama:pull', name),
  chat: (args) => ipcRenderer.invoke('ollama:chat', args),
  onChatChunk: (cb) => {
    const fn = (_e: unknown, d: unknown) => cb(d);
    ipcRenderer.on('ollama:chat:chunk', fn);
    return () => ipcRenderer.removeListener('ollama:chat:chunk', fn);
  },
  onChatDone: (cb: () => void) => {
    const fn = () => cb();
    ipcRenderer.on('ollama:chat:done', fn);
    return () => ipcRenderer.removeListener('ollama:chat:done', fn);
  },
  onChatMetrics: (cb) => {
    const fn = (_e: unknown, d: unknown) => cb(d as any);
    ipcRenderer.on('ollama:chat:metrics', fn);
    return () => ipcRenderer.removeListener('ollama:chat:metrics', fn);
  },
  embed: (payload) => ipcRenderer.invoke('ollama:embed', payload),
  onPullProgress: (cb: (line: string) => void) => {
    const fn = (_e: unknown, line: string) => cb(line);
    ipcRenderer.on('ollama:pull:progress', fn);
    return () => ipcRenderer.removeListener('ollama:pull:progress', fn);
  },
  getBaseURL: () => ipcRenderer.invoke('ollama:baseURL'),
  ping: () => ipcRenderer.invoke('ollama:ping')
};

contextBridge.exposeInMainWorld('ollama', api);

// Debug: indicate preload executed
// eslint-disable-next-line no-console
console.log('[preload] bridge injected: window.ollama available');
