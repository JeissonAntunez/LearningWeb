import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
  if (result.error) { console.error(result.error.message); process.exit(1); }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
run(process.execPath, [process.env.npm_execpath, 'ci']);
const python = path.join(root, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
if (!existsSync(python)) {
  run(process.platform === 'win32' ? 'py' : 'python3.13',
    process.platform === 'win32' ? ['-3.13', '-m', 'venv', '.venv'] : ['-m', 'venv', '.venv']);
}
run(python, ['-m', 'pip', 'install', '-r', 'backend/requirements.lock.txt']);
run(process.execPath, ['scripts/backend.mjs', 'migrate']);
console.log('\nListo. Inicia ambos servicios con npm run dev.');
