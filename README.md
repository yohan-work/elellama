## Electron + Ollama MVP (TypeScript/React/Vite)

로컬 Ollama 서버와 연동하는 최소 기능 데스크톱 앱입니다. 모델 목록 조회, 모델 Pull, 채팅 스트리밍, 임베딩 호출을 제공합니다. 보안 모드(contextIsolation, sandbox)를 유지하며 preload에서만 안전한 IPC 브릿지를 노출합니다.
<img width="1203" height="644" alt="image" src="https://github.com/user-attachments/assets/b36a36ed-9bda-413d-bff8-fa0757267ceb" />


### 요구 사항
- Node.js 18+ (권장 LTS)
- Ollama 설치 및 로컬 서버 실행 (기본 `http://127.0.0.1:11434`)
- macOS/Windows/Linux 지원

### 설치 및 실행
```
npm i
npm run dev
```
- 개발 모드: Vite dev 서버 + Electron 동시 실행

프로덕션 빌드 및 실행:
```
npm run build
npm run start
```

### 제공 기능
- 모델 목록: IPC `ollama:list` → GET `/api/tags`
- 모델 Pull: IPC `ollama:pull` → POST `/api/pull` (진행 로그 스트리밍)
- 채팅 Stream: IPC `ollama:chat` → POST `/api/chat` (`stream: true`) NDJSON 파서로 토큰 단위 표시, 성능 지표(첫 토큰 latency, tokens/sec, 추정 토큰수)
- 임베딩: IPC `ollama:embed` → POST `/api/embeddings`
- 설정: BaseURL 표시 및 Ping 버튼으로 연결 확인

### 수동 테스트 플로우
1) 상단 `Ping` → 상태 OK 확인
2) 좌측 `모델 선택`에서 목록 확인, 필요 시 `Pull`
   - 예: `llama3:latest` 선택 후 Pull
3) 우측 채팅에서 프롬프트 입력 → `전송`
   - 스트리밍 토큰 표시, 상단에 첫 토큰 latency / tokens/sec / 추정 토큰수 표시
4) 좌측 `임베딩 테스트`에 텍스트 입력 → `Embed`
   - 벡터 길이/앞부분 샘플 출력

### 문제 해결
- Ping/연결 실패: Ollama 실행 여부(`ollama serve`), `OLLAMA_BASE_URL`, 포트(11434) 확인
- Pull 실패: 네트워크/디스크 공간/모델명 확인
- 채팅/임베딩 실패: 모델 설치 여부(`ollama list`), 서버 로그 확인

### 보안 설정
- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`
- `preload.ts`에서만 `window.ollama` 브릿지 노출
- IPC 네임스페이스: `ollama:*`

### 스크립트
- `npm run dev`: 개발 (Vite + Electron + tsc watch)
- `npm run build`: 빌드 (renderer, main)
- `npm run start`: 프로덕션 실행
- `npm run lint`, `npm run format`

### 프로젝트 구조
```
project/
  package.json
  tsconfig.json
  tsconfig.main.json
  tsconfig.renderer.json
  vite.config.ts
  scripts/start-dev.ts
  src/
    main/
      main.ts
      ollama.ts
      env.ts
      types.ts
    preload/
      preload.ts
      types.ts
    renderer/
      index.html
      main.tsx
      App.tsx
      components/
        Chat.tsx
        Models.tsx
        Console.tsx
      lib/
        time.ts
        ndjson.ts
    shared/
      types.ts
```


