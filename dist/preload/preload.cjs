"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// Preload must be CommonJS-compatible. Avoid ESM-only syntax in NodeNext environment.
const electron_1 = require("electron");
const api = {
    list: () => electron_1.ipcRenderer.invoke('ollama:list'),
    pull: (name) => electron_1.ipcRenderer.invoke('ollama:pull', name),
    chat: (args) => electron_1.ipcRenderer.invoke('ollama:chat', args),
    onChatChunk: (cb) => {
        const fn = (_e, d) => cb(d);
        electron_1.ipcRenderer.on('ollama:chat:chunk', fn);
        return () => electron_1.ipcRenderer.removeListener('ollama:chat:chunk', fn);
    },
    onChatDone: (cb) => {
        const fn = () => cb();
        electron_1.ipcRenderer.on('ollama:chat:done', fn);
        return () => electron_1.ipcRenderer.removeListener('ollama:chat:done', fn);
    },
    onChatMetrics: (cb) => {
        const fn = (_e, d) => cb(d);
        electron_1.ipcRenderer.on('ollama:chat:metrics', fn);
        return () => electron_1.ipcRenderer.removeListener('ollama:chat:metrics', fn);
    },
    embed: (payload) => electron_1.ipcRenderer.invoke('ollama:embed', payload),
    onPullProgress: (cb) => {
        const fn = (_e, line) => cb(line);
        electron_1.ipcRenderer.on('ollama:pull:progress', fn);
        return () => electron_1.ipcRenderer.removeListener('ollama:pull:progress', fn);
    },
    getBaseURL: () => electron_1.ipcRenderer.invoke('ollama:baseURL'),
    ping: () => electron_1.ipcRenderer.invoke('ollama:ping')
};
electron_1.contextBridge.exposeInMainWorld('ollama', api);
// Debug: indicate preload executed
// eslint-disable-next-line no-console
console.log('[preload] bridge injected: window.ollama available');
