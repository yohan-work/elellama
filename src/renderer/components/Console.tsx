import React from 'react';

const Console: React.FC = () => {
  const [logs, setLogs] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (!window.ollama) return;
    const off = window.ollama.onPullProgress((line) => {
      setLogs((prev) => [...prev, line]);
    });
    return () => off?.();
  }, []);

  return (
    <div style={{ border: '1px solid #ccc', padding: 8, height: 200, overflow: 'auto', background: '#f7f7f7' }}>
      <div style={{ marginBottom: 8, display: 'flex', gap: 8 }}>
        <button onClick={() => setLogs([])}>Clear</button>
      </div>
      <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{logs.join('\n')}</pre>
    </div>
  );
};

export default Console;


