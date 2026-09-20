/* Run with ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/verify-workspace-fields.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const Database = require('better-sqlite3');
const esbuild = require('esbuild');

async function main() {
  const root = path.resolve(__dirname, '..');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'devventory-workspace-'));
  fs.mkdirSync(path.join(directory, 'database'));
  const dbPath = path.join(directory, 'database/app.db');
  const legacy = new Database(dbPath);
  legacy.exec(`
    CREATE TABLE projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, description TEXT,
      status TEXT NOT NULL DEFAULT 'active', priority TEXT NOT NULL DEFAULT 'medium',
      folder_path TEXT, repo_frontend TEXT, repo_backend TEXT, live_url TEXT,
      staging_url TEXT, documentation_url TEXT, created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL, last_activity_at TEXT NOT NULL
    );
    CREATE TABLE project_apps (
      id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, name TEXT NOT NULL,
      app_type TEXT NOT NULL DEFAULT 'web', folder_path TEXT, port INTEGER, dev_url TEXT,
      live_url TEXT, repo_url TEXT, run_command TEXT, tech_stack TEXT, notes TEXT,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    INSERT INTO projects(name,created_at,updated_at,last_activity_at) VALUES('Legacy','now','now','now');
    INSERT INTO project_apps(project_id,name,created_at,updated_at) VALUES(1,'Legacy web','now','now');
  `);
  legacy.close();

  const result = await esbuild.build({
    stdin: { contents: `
      export { initDatabase } from './src/main/database/client';
      export { registerProjectsIpc } from './src/main/features/projects/projects.ipc';
      export { registerAppsIpc } from './src/main/features/apps/apps.ipc';
      export { handlers } from 'electron';
    `, resolveDir: root, loader: 'ts' },
    bundle: true, write: false, platform: 'node', format: 'cjs', external: ['better-sqlite3'],
    plugins: [{ name: 'electron-fixture', setup(build) {
      build.onResolve({ filter: /^electron$/ }, () => ({ path: 'electron', namespace: 'fixture' }));
      build.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ contents: `
        export const app = { getPath: () => ${JSON.stringify(directory)} };
        export const handlers = new Map();
        export const ipcMain = { handle: (key, callback) => handlers.set(key, callback) };
      `, loader: 'js' }));
    }}],
  });
  const compiled = new Module(path.join(root, 'workspace-fields-test.cjs'), module);
  compiled.filename = path.join(root, 'workspace-fields-test.cjs');
  compiled.paths = module.paths;
  compiled._compile(result.outputFiles[0].text, compiled.filename);
  compiled.exports.initDatabase();

  const db = new Database(dbPath);
  const projectColumns = db.pragma('table_info(projects)').map((column) => column.name);
  const appColumns = db.pragma('table_info(project_apps)').map((column) => column.name);
  for (const column of ['client_name', 'agreed_amount', 'paid_amount', 'currency', 'credentials_reference']) assert.ok(projectColumns.includes(column), column);
  for (const column of ['current_branch', 'production_branch']) assert.ok(appColumns.includes(column), column);
  assert.equal(db.prepare('SELECT name FROM projects WHERE id=1').get().name, 'Legacy');

  const api = compiled.exports;
  api.registerProjectsIpc(); api.registerAppsIpc();
  const project = await api.handlers.get('projects:create')({}, {
    name: 'Client project', status: 'waiting_client',
    clientName: 'Ahmed', agreedAmount: 1000, paidAmount: 400, currency: 'USD',
  });
  assert.equal(project.success, true, project.error);
  const app = await api.handlers.get('apps:create')({}, {
    projectId: project.data.id, name: 'Web', currentBranch: 'feature/payment', productionBranch: 'main',
  });
  assert.equal(app.success, true, app.error);
  assert.equal(app.data.currentBranch, 'feature/payment');
  const activities = await api.handlers.get('projects:getActivities')({}, project.data.id, 20);
  assert.equal(activities.success, true, activities.error);
  assert.ok(activities.data.some((activity) => activity.actionType === 'added_app'));
  db.close();
  console.log('PASS workspace fields: legacy migration, client data, internal Git fields, and project activity.');
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
