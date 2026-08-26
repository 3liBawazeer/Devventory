import { createServer } from 'vite';
import { spawn } from 'child_process';
import { build } from 'esbuild';
import electronPath from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let electronProcess = null;

async function buildMainAndPreload() {
  await build({
    entryPoints: [path.join(rootDir, 'src/main/main.ts')],
    bundle: true,
    platform: 'node',
    target: 'node20',
    external: ['electron', 'better-sqlite3'],
    outfile: path.join(rootDir, 'dist/main/main.js'),
    format: 'cjs',
  });

  await build({
    entryPoints: [path.join(rootDir, 'src/preload/preload.ts')],
    bundle: true,
    platform: 'node',
    target: 'node20',
    external: ['electron'],
    outfile: path.join(rootDir, 'dist/preload/preload.js'),
    format: 'cjs',
  });
}

function startElectron(devServerUrl) {
  if (electronProcess) {
    electronProcess.kill();
    electronProcess = null;
  }

  electronProcess = spawn(electronPath, ['.'], {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: devServerUrl,
      NODE_ENV: 'development',
    },
  });

  electronProcess.on('close', () => {
    process.exit(0);
  });
}

async function startDev() {
  console.log('🚀 Building Main and Preload scripts...');
  await buildMainAndPreload();

  console.log('⚡ Starting Vite Dev Server...');
  const server = await createServer({
    configFile: path.join(rootDir, 'vite.config.ts'),
    root: rootDir,
  });

  await server.listen();
  const address = server.httpServer.address();
  const url = `http://localhost:${address.port}`;
  console.log(`✨ Vite Dev Server running at ${url}`);

  startElectron(url);
}

startDev().catch((err) => {
  console.error('❌ Dev start failed:', err);
  process.exit(1);
});
