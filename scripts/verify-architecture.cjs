const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const rendererRoot = path.join(root, 'src/renderer');
const mainFeaturesRoot = path.join(root, 'src/main/features');
const allowedApiFiles = new Set([
  path.join(rendererRoot, 'core/system.gateway.ts'),
]);

function sourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(target);
    return /\.(ts|tsx)$/.test(entry.name) ? [target] : [];
  });
}

const violations = [];
for (const file of sourceFiles(rendererRoot)) {
  const normalized = file.split(path.sep).join('/');
  const isRepository = normalized.includes('/features/') && normalized.includes('/data/');
  if (isRepository || allowedApiFiles.has(file)) continue;
  const source = fs.readFileSync(file, 'utf8');
  if (source.includes('window.api')) violations.push(path.relative(root, file));
}

if (violations.length) {
  console.error('Direct window.api access is only allowed inside feature repositories or core gateways:');
  for (const file of violations) console.error(`- ${file}`);
  process.exitCode = 1;
} else {
  console.log('PASS architecture boundaries: renderer presentation uses repositories and gateways.');
}

const mainViolations = [];
for (const file of sourceFiles(mainFeaturesRoot)) {
  const source = fs.readFileSync(file, 'utf8');
  if (file.endsWith('.ipc.ts') && /from\s+['"][^'"]*(\.repository|\/database\/)/.test(source)) {
    mainViolations.push(`${path.relative(root, file)}: IPC must call a service, not a repository/database`);
  }
  if (file.endsWith('.repository.ts') && /from\s+['"][^'"]*(\.service|\.ipc)/.test(source)) {
    mainViolations.push(`${path.relative(root, file)}: repository cannot depend on services or IPC`);
  }
  if (file.endsWith('.service.ts') && /from\s+['"][^'"]*\.ipc/.test(source)) {
    mainViolations.push(`${path.relative(root, file)}: service cannot depend on IPC`);
  }
}

if (mainViolations.length) {
  console.error('Main-process architecture boundary violations:');
  for (const violation of mainViolations) console.error(`- ${violation}`);
  process.exitCode = 1;
} else {
  console.log('PASS architecture boundaries: IPC -> services -> repositories.');
}
