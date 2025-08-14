import React from 'react';
import Models from './components/Models';
import Chat from './components/Chat';
import Console from './components/Console';
import { formatMs } from './lib/time';
import type { ChatMetrics } from '@shared/types';

const App: React.FC = () => {
  const [baseURL, setBaseURL] = React.useState<string>('');
  const [ping, setPing] = React.useState<'idle' | 'ok' | 'fail'>('idle');
  const [selectedModel, setSelectedModel] = React.useState<string>('');
  const [embedText, setEmbedText] = React.useState('');
  const [embedInfo, setEmbedInfo] = React.useState<string>('');
  const [metrics, setMetrics] = React.useState<ChatMetrics | null>(null);

  React.useEffect(() => {
    if (!window.ollama) return;
    window.ollama.getBaseURL().then(setBaseURL).catch(() => setBaseURL('(불명)'));
  }, []);

  const doPing = async () => {
    setPing('idle');
    try {
      const res = await window.ollama.ping();
      setPing(res.ok ? 'ok' : 'fail');
      if (!res.ok) throw new Error(res.error || 'unknown');
    } catch (e) {
      console.error(e);
      setPing('fail');
      alert('Ping 실패: Ollama 서버가 켜져 있는지, 포트가 올바른지 확인하세요. 기본: http://127.0.0.1:11434');
    }
  };

  const doEmbed = async () => {
    if (!embedText.trim()) return;
    try {
      const res = await window.ollama.embed({ model: 'nomic-embed-text', input: embedText.trim() });
      const arr = (res && (res.embeddings || res.embedding || res.data)) as number[] | number[][] | undefined;
      const vector = Array.isArray(arr) && typeof arr[0] === 'number' ? (arr as number[]) : Array.isArray(arr) ? (arr as number[][])[0] : [];
      const head = vector.slice(0, 8).map((v) => v.toFixed(4)).join(', ');
      setEmbedInfo(`dim=${vector.length}, sample=[${head}${vector.length > 8 ? ', ...' : ''}]`);
    } catch (e) {
      console.error(e);
      alert('임베딩 실패. 모델(nomic-embed-text) 설치 여부와 Ollama 상태를 확인하세요.');
    }
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: 10, borderBottom: '1px solid #ddd', display: 'flex', gap: 16, alignItems: 'center' }}>
        <div><strong>BaseURL</strong>: {baseURL || '(알 수 없음)'}</div>
        <div>
          <button onClick={doPing}>Ping</button>
          <span style={{ marginLeft: 8 }}>
            상태: {ping === 'idle' ? '-' : ping === 'ok' ? 'OK' : 'FAIL'}
          </span>
        </div>
        {metrics && (
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 12 }}>
            <span>첫 토큰: {formatMs(metrics.firstTokenLatencyMs)}</span>
            <span>토큰/초: {metrics.tokensPerSecond.toFixed(2)}</span>
            <span>총 토큰≈ {metrics.outputTokenCount}</span>
          </div>
        )}
      </div>
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <div style={{ width: 360, padding: 12, borderRight: '1px solid #eee', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section>
            <h3 style={{ margin: '8px 0' }}>모델 선택</h3>
            <Models onModelChange={setSelectedModel} />
          </section>
          <section>
            <h3 style={{ margin: '8px 0' }}>임베딩 테스트</h3>
            <textarea value={embedText} onChange={(e) => setEmbedText(e.target.value)} placeholder="텍스트 입력" style={{ width: '100%', height: 80 }} />
            <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
              <button onClick={doEmbed}>Embed</button>
              <span>{embedInfo}</span>
            </div>
          </section>
          <section>
            <h3 style={{ margin: '8px 0' }}>Pull 콘솔</h3>
            <Console />
          </section>
        </div>
        <div style={{ flex: 1, padding: 12, display: 'flex', minHeight: 0 }}>
          <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
            <Chat model={selectedModel} onMetrics={setMetrics} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;


