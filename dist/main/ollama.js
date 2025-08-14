import { ipcMain } from 'electron';
import { OLLAMA_BASE_URL } from './env.js';
import { z } from 'zod';
// Use global fetch (Node 18+ has undici fetch)
async function* iterateNDJSON(stream) {
    const reader = stream.getReader();
    const decoder = new TextDecoder('utf-8');
    let { value, done } = await reader.read();
    let buffer = '';
    while (!done) {
        buffer += decoder.decode(value, { stream: true });
        let boundary = buffer.indexOf('\n');
        while (boundary !== -1) {
            const line = buffer.slice(0, boundary).trim();
            buffer = buffer.slice(boundary + 1);
            if (line.length > 0)
                yield line;
            boundary = buffer.indexOf('\n');
        }
        ({ value, done } = await reader.read());
    }
    if (buffer.trim().length > 0) {
        yield buffer.trim();
    }
}
export const registerOllamaHandlers = (win) => {
    const PullSchema = z.string().min(1, 'name is required');
    const ChatMessageSchema = z.object({
        role: z.enum(['user', 'assistant', 'system']),
        content: z.string()
    });
    const ChatRequestSchema = z.object({
        model: z.string().min(1),
        messages: z.array(ChatMessageSchema).min(1)
    });
    const EmbedSchema = z.object({
        model: z.string().min(1),
        input: z.string().min(1)
    });
    // 0) Base URL reveal (read-only)
    ipcMain.handle('ollama:baseURL', async () => OLLAMA_BASE_URL);
    // 0.5) Ping helper (returns ok / error)
    ipcMain.handle('ollama:ping', async () => {
        try {
            const url = `${OLLAMA_BASE_URL}/api/tags`;
            const res = await fetch(url, { method: 'GET' });
            if (!res.ok)
                throw new Error(`${res.status} ${res.statusText}`);
            return { ok: true };
        }
        catch (err) {
            console.error('[ollama:ping] error:', err?.message ?? err);
            return { ok: false, error: String(err?.message ?? err) };
        }
    });
    // 1) List models
    ipcMain.handle('ollama:list', async () => {
        const url = `${OLLAMA_BASE_URL}/api/tags`;
        try {
            const res = await fetch(url);
            if (!res.ok) {
                throw new Error(`HTTP ${res.status} ${res.statusText}`);
            }
            return (await res.json());
        }
        catch (err) {
            console.error('[ollama:list] baseURL=', OLLAMA_BASE_URL, 'error=', err?.message ?? err);
            throw err;
        }
    });
    // 2) Pull model with streaming progress
    ipcMain.handle('ollama:pull', async (_e, name) => {
        PullSchema.parse(name);
        const res = await fetch(`${OLLAMA_BASE_URL}/api/pull`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name })
        });
        if (!res.ok || !res.body) {
            throw new Error(`Failed to pull model: ${res.status} ${res.statusText}`);
        }
        for await (const line of iterateNDJSON(res.body)) {
            win.webContents.send('ollama:pull:progress', line);
        }
        return true;
    });
    // 3) Chat streaming
    ipcMain.handle('ollama:chat', async (_e, args) => {
        ChatRequestSchema.parse(args);
        const startedAt = Date.now();
        let firstTokenAt = null;
        let outputTokenCount = 0;
        const res = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...args, stream: true })
        });
        if (!res.ok || !res.body) {
            throw new Error(`Failed to chat: ${res.status} ${res.statusText}`);
        }
        try {
            for await (const line of iterateNDJSON(res.body)) {
                if (!firstTokenAt)
                    firstTokenAt = Date.now();
                // parse each line and forward
                try {
                    const json = JSON.parse(line);
                    const text = json.message?.content ?? '';
                    if (text) {
                        outputTokenCount += Math.max(1, Math.floor(text.length / 4));
                    }
                    win.webContents.send('ollama:chat:chunk', json);
                }
                catch (e) {
                    win.webContents.send('ollama:chat:chunk', { message: { content: '' } });
                }
            }
        }
        finally {
            const finishedAt = Date.now();
            const firstTokenLatencyMs = (firstTokenAt ?? finishedAt) - startedAt;
            const totalElapsedMs = finishedAt - startedAt;
            const tokensPerSecond = totalElapsedMs > 0 ? (outputTokenCount / totalElapsedMs) * 1000 : 0;
            const metrics = {
                firstTokenLatencyMs,
                totalElapsedMs,
                outputTokenCount,
                tokensPerSecond
            };
            win.webContents.send('ollama:chat:metrics', metrics);
            win.webContents.send('ollama:chat:done');
        }
        return true;
    });
    // 4) Embeddings
    ipcMain.handle('ollama:embed', async (_e, payload) => {
        EmbedSchema.parse(payload);
        const res = await fetch(`${OLLAMA_BASE_URL}/api/embeddings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: payload.model, prompt: payload.input })
        });
        if (!res.ok) {
            throw new Error(`Failed to embed: ${res.status} ${res.statusText}`);
        }
        return res.json();
    });
};
