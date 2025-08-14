import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import chokidar from 'chokidar';
import { rm } from 'node:fs/promises';
import { copyFile } from 'node:fs/promises';

async function findFreePort(start = 5173, max = 5200): Promise<number> {
  const net = await import('node:net');
  const tryPort = (port: number) =>
    new Promise<boolean>((res) => {
      const server = net.createServer();
      server.once('error', () => res(false));
      server.once('listening', () => server.close(() => res(true)));
      server.listen(port, '127.0.0.1');
    });
  for (let p = start; p <= max; p++) {
    // eslint-disable-next-line no-await-in-loop
    if (await tryPort(p)) return p;
  }
  return start;
}

// Simple dev orchestrator: tsc -w (main+preload) → vite dev → electron .

function spawnProcess(cmd: string, args: string[], name: string) {
  const child = spawn(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  child.on('exit', (code) => {
    console.log(`[${name}] exited with code ${code}`);
    process.exit(code ?? 0);
  });
  return child;
}

async function waitForDistMain() {
  const target = resolve(process.cwd(), 'dist/main/main.js');
  if (existsSync(target)) return;
  console.log('[dev] Waiting for TypeScript build (dist/main/main.js)...');
  await new Promise<void>((resolveWait) => {
    const watcher = chokidar.watch(resolve(process.cwd(), 'dist/main/main.js'), { ignoreInitial: true });
    watcher.on('add', () => {
      watcher.close();
      resolveWait();
    });
  });
}

async function waitForPreload() {
  const js = resolve(process.cwd(), 'dist/preload/preload.js');
  const cjs = resolve(process.cwd(), 'dist/preload/preload.cjs');
  if (existsSync(js) || existsSync(cjs)) return;
  console.log('[dev] Waiting for TypeScript build (dist/preload/preload.js|.cjs)...');
  await new Promise<void>((resolveWait) => {
    const watcher = chokidar.watch([js, cjs], { ignoreInitial: true });
    watcher.on('add', () => {
      watcher.close();
      resolveWait();
    });
  });
}

async function main() {
  // Clean previous dist to avoid stale ESM paths
  try {
    await rm(resolve(process.cwd(), 'dist'), { recursive: true, force: true });
  } catch {}
  // 1) tsc -w (main ESM) and tsc -w (preload CJS)
  const tscMain = spawnProcess('tsc', ['-p', 'tsconfig.main.json', '-w', '--preserveWatchOutput'], 'tsc:main');
  const tscPreload = spawnProcess('tsc', ['-p', 'tsconfig.preload.json', '-w', '--preserveWatchOutput'], 'tsc:preload');

  // 2) wait until dist/main/main.js exists once
  await waitForDistMain();
  await waitForPreload();
  // Ensure CommonJS preload file extension for Electron when package type is module
  try {
    const js = resolve(process.cwd(), 'dist/preload/preload.js');
    const cjs = resolve(process.cwd(), 'dist/preload/preload.cjs');
    if (!existsSync(cjs) && existsSync(js)) {
      await copyFile(js, cjs);
      console.log('[dev] Created', cjs);
    }
  } catch (e) {
    console.warn('[dev] Failed to create preload.cjs', e);
  }

  // 3) start Vite dev server for renderer
  const port = await findFreePort(5173, 5200);
  const vite = spawnProcess('vite', ['--port', String(port), '--strictPort=false'], 'vite');

  // 4) start Electron, with VITE_DEV_SERVER_URL for main to load
  const devServerUrl = `http://localhost:${port}`;
  const electronEnv = { ...process.env, VITE_DEV_SERVER_URL: devServerUrl, NODE_ENV: 'development' };
  const electron = spawn('electron', ['.'], {
    stdio: 'inherit',
    env: electronEnv,
    shell: process.platform === 'win32'
  });

  const cleanup = () => {
    electron.kill();
    vite.kill();
    tscMain.kill();
    tscPreload.kill();
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});


