import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const python = path.join(root, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
if (!existsSync(python)) {
  console.error('Falta el entorno de Python. Ejecuta npm run setup.');
  process.exit(1);
}
function run(args) {
  const result = spawnSync(python, args, { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const mode = process.argv[2] ?? 'dev';
if (mode === 'test') {
  run(['-m', 'pytest', '-q']);
} else if (mode === 'lint') {
  run(['-m', 'ruff', 'check', 'backend']);
  run(['-m', 'ruff', 'format', '--check', 'backend']);
} else {
  run(['-m', 'alembic', '-c', 'backend/alembic.ini', 'upgrade', 'head']);
  if (mode !== 'migrate') {
    const child = spawn(python, [
      '-m', 'uvicorn', 'backend.app.main:app', '--host', '127.0.0.1', '--port', '8000',
      ...(mode === 'dev' ? ['--reload', '--reload-dir', 'backend/app'] : []),
    ], { cwd: root, stdio: 'inherit' });
    child.on('error', (error) => { console.error(error); process.exit(1); });
    child.on('exit', (code) => process.exit(code ?? 0));
    process.on('SIGINT', () => child.kill('SIGINT'));
    process.on('SIGTERM', () => child.kill('SIGTERM'));
  }
}
