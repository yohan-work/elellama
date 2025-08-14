import React from 'react';
import type { ModelListResponse } from '@shared/types';

interface Props {
  onModelChange?: (model: string) => void;
}

const STORAGE_KEY = 'ollama:selectedModel';

const Models: React.FC<Props> = ({ onModelChange }) => {
  const [models, setModels] = React.useState<string[]>([]);
  const [selected, setSelected] = React.useState<string>(
    () => localStorage.getItem(STORAGE_KEY) || ''
  );
  const [loading, setLoading] = React.useState(false);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    try {
      const res: ModelListResponse = await window.ollama.list();
      const names = (res.models || []).map((m) => m.name);
      setModels(names);
      if (!selected && names.length > 0) {
        setSelected(names[0]);
        localStorage.setItem(STORAGE_KEY, names[0]);
        onModelChange?.(names[0]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [onModelChange, selected]);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      await refresh();
    })();
    return () => {
      mounted = false;
    };
  }, [refresh]);

  const onSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelected(val);
    localStorage.setItem(STORAGE_KEY, val);
    onModelChange?.(val);
  };

  const pull = async () => {
    if (!selected) return;
    try {
      await window.ollama.pull(selected);
    } catch (e) {
      alert('Pull 실패. Ollama가 실행 중인지 확인하세요.');
      console.error(e);
    }
  };

  const missing = selected && !models.includes(selected);

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <select value={selected} onChange={onSelect} style={{ minWidth: 220 }}>
          {models.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
          {models.length === 0 && <option value="">(모델 없음)</option>}
        </select>
        <button onClick={refresh} disabled={loading}>
          {loading ? '로딩...' : '새로고침'}
        </button>
        <button onClick={pull} disabled={!selected} title="선택된 모델 Pull">
          Pull
        </button>
      </div>
      {missing && (
        <div style={{ color: '#b00', marginTop: 6 }}>
          선택된 모델이 로컬에 없습니다. Pull을 실행하세요.
        </div>
      )}
    </div>
  );
};

export default Models;
