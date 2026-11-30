import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function waitForVite(url, timeoutMs = 20000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode === 200) resolve();
        else retry();
      });
      req.on('error', retry);
      req.setTimeout(1500, () => req.destroy());
    };
    const retry = () => {
      if (Date.now() - start > timeoutMs) {
        reject(new Error('Vite dev server timed out'));
        return;
      }
      setTimeout(check, 250);
    };
    check();
  });
}

const viteProc = spawn(
  process.execPath,
  [path.join(rootDir, 'node_modules/vite/bin/vite.js'), '--port', '5173', '--strictPort', '--host', '127.0.0.1'],
  { cwd: rootDir, stdio: 'inherit' }
);

const devUrl = 'http://127.0.0.1:5173/';

try {
  await waitForVite(devUrl);
  const electronBin = path.join(
    rootDir,
    'node_modules/.bin',
    process.platform === 'win32' ? 'electron.cmd' : 'electron'
  );
  const elecProc = spawn(electronBin, ['.'], {
    cwd: rootDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, VITE_DEV_SERVER_URL: devUrl },
  });
  elecProc.on('exit', (code) => {
    viteProc.kill();
    process.exit(code ?? 0);
  });
} catch (err) {
  console.error(err);
  viteProc.kill();
  process.exit(1);
}
