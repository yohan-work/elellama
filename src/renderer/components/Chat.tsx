import React from 'react';
import type { ChatMetrics, ChatRequestPayload } from '@shared/types';

interface Props {
  model: string;
  onMetrics?: (m: ChatMetrics) => void;
}

const Chat: React.FC<Props> = ({ model, onMetrics }) => {
  const [systemPrompt, setSystemPrompt] = React.useState('');
  const [prompt, setPrompt] = React.useState('');
  const [answer, setAnswer] = React.useState('');
  const [streaming, setStreaming] = React.useState(false);

  React.useEffect(() => {
    if (!window.ollama) return;
    const offChunk = window.ollama.onChatChunk((chunk) => {
      const text = (chunk && (chunk as any).message?.content) || '';
      if (text) setAnswer((prev) => prev + text);
    });
    const offDone = window.ollama.onChatDone(() => setStreaming(false));
    const offMetrics = window.ollama.onChatMetrics((m) => onMetrics?.(m as any));
    return () => {
      offChunk?.();
      offDone?.();
      offMetrics?.();
    };
  }, [onMetrics]);

  const send = async () => {
    if (!model || !prompt.trim()) return;
    setAnswer('');
    setStreaming(true);
    const messages: ChatRequestPayload['messages'] = [];
    if (systemPrompt.trim()) messages.push({ role: 'system', content: systemPrompt.trim() });
    messages.push({ role: 'user', content: prompt.trim() });
    try {
      await window.ollama.chat({ model, messages });
    } catch (e) {
      setStreaming(false);
      alert('채팅 호출 실패. Ollama 연결을 확인하세요.');
      console.error(e);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, height: '100%' }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <textarea
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          placeholder="시스템 프롬프트 (선택)"
          style={{ flex: 1, height: 60 }}
        />
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="메시지를 입력하세요"
          style={{ flex: 1, height: 80 }}
        />
        <button onClick={send} disabled={streaming} style={{ width: 100 }}>
          {streaming ? '전송중...' : '전송'}
        </button>
      </div>
      <div style={{ flex: 1, border: '1px solid #ccc', padding: 8, overflow: 'auto', whiteSpace: 'pre-wrap' }}>
        {answer || (streaming ? '수신 대기...' : '응답이 여기에 표시됩니다')}
      </div>
    </div>
  );
};

export default Chat;


