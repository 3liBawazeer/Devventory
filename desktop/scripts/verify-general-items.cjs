/* Run with ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/verify-general-items.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const Database = require('better-sqlite3');
const esbuild = require('esbuild');

async function main() {
  const root = path.resolve(__dirname, '..');
  const source = fs.readFileSync(path.join(root, 'src/main/database/client.ts'), 'utf8');
  const ddl = source.match(/sqlite\.exec\(`([\s\S]*?)`\);/)[1];
  for (const mode of ['fresh', 'legacy', 'legacy-app-links']) {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'devventory-general-'));
    fs.mkdirSync(path.join(directory, 'database'));
    const dbPath = path.join(directory, 'database/app.db');
    if (mode !== 'fresh') {
      const db = new Database(dbPath);
      db.pragma('foreign_keys = ON');
      let legacyDDL = ddl;
      for (const table of ['tasks', 'notes', 'issues', 'services_list']) {
        legacyDDL = legacyDDL.replace(new RegExp(`(CREATE TABLE IF NOT EXISTS ${table} \\([\\s\\S]*?project_id INTEGER),`), '$1 NOT NULL,');
      }
      db.exec(legacyDDL);
      db.exec("INSERT INTO projects(id,name,created_at,updated_at,last_activity_at) VALUES(1,'Project','now','now','now'); INSERT INTO project_apps(id,project_id,name,created_at,updated_at) VALUES(1,1,'Web','now','now');");
      if (mode === 'legacy-app-links') {
        for (const table of ['tasks', 'notes', 'issues', 'services_list']) {
          db.exec(`ALTER TABLE ${table} ADD COLUMN app_id INTEGER REFERENCES project_apps(id) ON DELETE SET NULL`);
          db.exec(`CREATE INDEX ${table}_existing_index ON ${table}(project_id)`);
          db.exec(`CREATE TRIGGER ${table}_existing_trigger BEFORE INSERT ON ${table} WHEN NEW.app_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM project_apps WHERE id = NEW.app_id AND project_id = NEW.project_id) BEGIN SELECT RAISE(ABORT,'Wrong project'); END`);
        }
        db.exec("CREATE TRIGGER existing_service_links BEFORE INSERT ON service_apps WHEN NOT EXISTS (SELECT 1 FROM services_list s JOIN project_apps a ON a.project_id=s.project_id WHERE s.id=NEW.service_id AND a.id=NEW.app_id) BEGIN SELECT RAISE(ABORT,'Wrong service project'); END");
      }
      db.exec("INSERT INTO notes(id,project_id,title,created_at,updated_at) VALUES(1,1,'Note','now','now'); INSERT INTO issues(id,project_id,title,created_at,updated_at) VALUES(1,1,'Issue','now','now'); INSERT INTO tasks(id,project_id,note_id,issue_id,title,created_at,updated_at) VALUES(1,1,1,1,'Task','now','now'),(90,1,NULL,NULL,'Deleted','now','now'); DELETE FROM tasks WHERE id=90; INSERT INTO services_list(id,project_id,service_name,created_at,updated_at) VALUES(1,1,'Service','now','now'); INSERT INTO service_apps(service_id,app_id) VALUES(1,1);");
      if (mode === 'legacy-app-links') for (const table of ['tasks', 'notes', 'issues', 'services_list']) db.exec(`UPDATE ${table} SET app_id=1 WHERE id=1`);
      db.close();
    }
    const result = await esbuild.build({
      stdin: { contents: `
        export { initDatabase } from './src/main/database/client';
        export { registerTasksIpc } from './src/main/features/tasks/tasks.ipc';
        export { registerNotesIpc } from './src/main/features/notes/notes.ipc';
        export { registerIssuesIpc } from './src/main/features/issues/issues.ipc';
        export { registerServicesIpc } from './src/main/features/services/services.ipc';
        export { registerAiIpc } from './src/main/features/ai/ai.ipc';
        export { handlers } from 'electron';
        export { matchesProjectFilter } from './src/renderer/components/common/ProjectFilter';
      `, resolveDir: root, loader: 'ts' }, bundle: true, write: false, platform: 'node', format: 'cjs', external: ['better-sqlite3'],
      plugins: [{ name: 'test-electron-path', setup(build) {
        build.onResolve({ filter: /^electron$/ }, () => ({ path: 'electron', namespace: 'fixture' }));
        build.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ contents: `export const app = { getPath: () => ${JSON.stringify(directory)} }; export const safeStorage = { isEncryptionAvailable: () => false }; export const handlers = new Map(); export const ipcMain = { handle: (key, callback) => handlers.set(key, callback) }; export const Notification = class { show() {} static isSupported() { return false; } }; export const powerMonitor = { on: () => {} };`, loader: 'js' }));
      }}],
    });
    const compiled = new Module(path.join(root, 'general-items-test.cjs'), module);
    compiled.filename = path.join(root, 'general-items-test.cjs');
    compiled.paths = module.paths;
    compiled._compile(result.outputFiles[0].text, compiled.filename);
    compiled.exports.initDatabase();
    const db = new Database(dbPath);
    db.pragma('foreign_keys = ON');
    for (const table of ['tasks', 'notes', 'issues', 'services_list']) {
      assert.equal(db.pragma(`table_info(${table})`).find(c => c.name === 'project_id').notnull, 0);
      const field = table === 'services_list' ? 'service_name' : 'title';
      db.exec(`INSERT INTO ${table}(project_id,${field},created_at,updated_at) VALUES(NULL,'General','now','now')`);
      assert.throws(() => db.exec(`UPDATE ${table} SET app_id=999 WHERE project_id IS NULL`));
    }
    assert.ok(db.pragma('table_info(tasks)').some(column => column.name === 'position' && column.notnull === 1));
    if (mode !== 'fresh') {
      assert.deepEqual(db.prepare('SELECT note_id,issue_id FROM tasks WHERE id=1').get(), { note_id: 1, issue_id: 1 });
      assert.equal(db.prepare("SELECT seq FROM sqlite_sequence WHERE name='tasks'").get().seq, 91);
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM service_apps').get().n, 1);
      assert.ok(fs.existsSync(`${dbPath}.before-general-items.backup`));
      if (mode === 'legacy-app-links') {
        assert.equal(db.prepare('SELECT app_id FROM tasks WHERE id=1').get().app_id, 1);
        assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE name='existing_service_links'").get());
      }
      db.exec('DELETE FROM projects WHERE id=1');
      for (const table of ['tasks', 'notes', 'issues', 'services_list']) assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n, 1);
    }
    assert.deepEqual(db.pragma('foreign_key_check'), []);
    // Reload via another module to verify repeated startup preserves general records.
    const reloaded = new Module(compiled.filename, module); reloaded.filename = compiled.filename; reloaded.paths = module.paths;
    reloaded._compile(result.outputFiles[0].text, reloaded.filename); reloaded.exports.initDatabase();
    for (const table of ['tasks', 'notes', 'issues', 'services_list']) assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE project_id IS NULL`).get().n, 1);
    const api = compiled.exports;
    api.registerTasksIpc(); api.registerNotesIpc(); api.registerIssuesIpc(); api.registerServicesIpc();
    for (const entity of ['notes', 'issues', 'tasks', 'services']) {
      const response = await api.handlers.get(`${entity}:create`)({}, {
        projectId: null, title: 'General via IPC', serviceName: 'General service via IPC', cost: 0, billingCycle: 'free',
      });
      assert.equal(response.success, true, response.error);
      assert.equal(response.data.projectId, null);
      const update = await api.handlers.get(`${entity}:update`)({}, { id: response.data.id, appId: null });
      assert.equal(update.success, true, update.error);
      const invalid = await api.handlers.get(`${entity}:create`)({}, { projectId: null, appId: 999, title: 'Invalid', serviceName: 'Invalid service', cost: 0, billingCycle: 'free' });
      assert.equal(invalid.success, false);
    }
    assert.equal(api.matchesProjectFilter(null, 'general'), true);
    assert.equal(api.matchesProjectFilter(1, 'general'), false);
    assert.equal(api.matchesProjectFilter(1, 'project:1'), true);
    assert.equal(api.matchesProjectFilter(null, 'project:1'), false);
    assert.equal(api.matchesProjectFilter(null, 'all'), true);
    assert.equal(api.matchesProjectFilter(1, 'all'), true);
    db.exec("INSERT INTO projects(id,name,created_at,updated_at,last_activity_at) VALUES(2,'App project','now','now','now'); INSERT INTO project_apps(id,project_id,name,created_at,updated_at) VALUES(2,2,'Mobile','now','now');");
    const note = await api.handlers.get('notes:create')({}, { projectId: 2, appId: 2, title: 'App editor note' });
    assert.equal(note.success, true, note.error);
    assert.equal(note.data.appId, 2);
    for (const appId of [undefined, 2]) {
      const task = await api.handlers.get('tasks:create')({}, { projectId: 2, appId, noteId: note.data.id, title: 'Task from app note' });
      assert.equal(task.success, true, task.error);
      assert.equal(task.data.appId, 2);
      assert.equal(task.data.noteId, note.data.id);
    }
    const boardTasks = [];
    for (const title of ['Board A', 'Board B', 'Board C']) {
      const created = await api.handlers.get('tasks:create')({}, { projectId: 2, appId: 2, title, status: 'todo' });
      assert.equal(created.success, true, created.error);
      boardTasks.push(created.data);
    }
    const [boardA, boardB, boardC] = boardTasks;
    let moved = await api.handlers.get('tasks:move')({}, { taskId: boardC.id, toStatus: 'todo', beforeTaskId: boardA.id });
    assert.equal(moved.success, true, moved.error);
    let ordered = db.prepare(`SELECT id FROM tasks WHERE id IN (?, ?, ?) ORDER BY position, created_at, id`).all(boardA.id, boardB.id, boardC.id).map(row => row.id);
    assert.deepEqual(ordered, [boardC.id, boardA.id, boardB.id]);
    moved = await api.handlers.get('tasks:move')({}, { taskId: boardA.id, toStatus: 'in_progress' });
    assert.equal(moved.success, true, moved.error);
    assert.equal(moved.data.status, 'in_progress');
    assert.equal(moved.data.completedAt, null);
    moved = await api.handlers.get('tasks:move')({}, { taskId: boardA.id, toStatus: 'done' });
    assert.equal(moved.success, true, moved.error);
    assert.ok(moved.data.completedAt);
    moved = await api.handlers.get('tasks:move')({}, { taskId: boardA.id, toStatus: 'todo', afterTaskId: boardB.id });
    assert.equal(moved.success, true, moved.error);
    assert.equal(moved.data.completedAt, null);
    ordered = db.prepare(`SELECT id FROM tasks WHERE id IN (?, ?, ?) AND status = 'todo' ORDER BY position, created_at, id`).all(boardA.id, boardB.id, boardC.id).map(row => row.id);
    assert.deepEqual(ordered, [boardC.id, boardB.id, boardA.id]);
    assert.deepEqual(db.prepare(`SELECT id FROM tasks WHERE id IN (?, ?, ?) AND status = 'todo' ORDER BY position, created_at, id`).all(boardA.id, boardB.id, boardC.id).map(row => row.id), ordered);
    const issue = await api.handlers.get('issues:create')({}, { projectId: 2, appId: note.data.appId, title: 'Issue from editor scope' });
    assert.equal(issue.success, true, issue.error);
    assert.equal(issue.data.appId, 2);
    assert.equal(issue.data.projectId, 2);
    const linkedIssue = await api.handlers.get('issues:create')({}, { projectId: 2, noteId: note.data.id, title: 'Linked problem' });
    assert.equal(linkedIssue.success, true, linkedIssue.error);
    assert.equal(linkedIssue.data.appId, 2);
    assert.equal(linkedIssue.data.noteId, note.data.id);
    const noteIssues = await api.handlers.get('issues:getByNoteId')({}, note.data.id);
    assert.deepEqual(noteIssues.data.map(item => item.id), [linkedIssue.data.id]);
    const relinked = await api.handlers.get('issues:update')({}, { id: issue.data.id, noteId: note.data.id });
    assert.equal(relinked.success, true, relinked.error);
    assert.equal(relinked.data.noteId, note.data.id);
    assert.equal(relinked.data.appId, 2);
    const generalNote = db.prepare('SELECT id FROM notes WHERE project_id IS NULL LIMIT 1').get();
    const invalidLink = await api.handlers.get('issues:update')({}, { id: issue.data.id, noteId: generalNote.id });
    assert.equal(invalidLink.success, false);
    const missingLink = await api.handlers.get('issues:create')({}, { projectId: 2, noteId: 9999, title: 'Invalid source' });
    assert.equal(missingLink.success, false);
    // Exercise both real AI IPC routes without calling an external provider.
    api.registerAiIpc();
    const profileSave = await api.handlers.get('ai:saveSettings')({}, { name: 'Fixture', provider: 'ollama', model: 'fixture', apiKey: 'http://localhost:11434' });
    assert.equal(profileSave.success, true, profileSave.error);
    const profileId = (await api.handlers.get('ai:getSettings')({})).data.profiles[0].id;
    const originalFetch = global.fetch;
    try {
      for (const kind of ['tasks', 'issues']) {
        const item = { title: 'Extracted fixture', priority: kind === 'issues' ? 'critical' : 'urgent', ...(kind === 'issues' ? { severity: 'high' } : {}) };
        global.fetch = async (_url, options) => {
          const request = JSON.parse(options.body);
          assert.ok(request.messages[0].content.includes(`"${kind}"`));
          return { ok: true, json: async () => ({ message: { content: JSON.stringify({ [kind]: [item, null, { title: '' }] }) } }) };
        };
        const extracted = await api.handlers.get(kind === 'issues' ? 'ai:extractIssues' : 'ai:extractTasks')({}, { profileId, noteContent: 'A note about bugs and work to do' });
        assert.equal(extracted.success, true, extracted.error);
        assert.equal(extracted.data.length, 1);
        assert.equal(extracted.data[0].priority, item.priority);
        if (kind === 'issues') assert.equal(extracted.data[0].severity, 'high');
        const stored = await api.handlers.get(`${kind}:create`)({}, { ...extracted.data[0], projectId: 2, noteId: note.data.id });
        assert.equal(stored.success, true, stored.error);
        assert.equal(stored.data.appId, 2);
        assert.equal(stored.data.noteId, note.data.id);
      }
      for (const [content, expectedSuccess] of [['```json\n{"issues":[]}\n```', true], ['not JSON', false], ['{"tasks":[]}', false]]) {
        global.fetch = async () => ({ ok: true, json: async () => ({ message: { content } }) });
        const result = await api.handlers.get('ai:extractIssues')({}, { profileId, noteContent: 'A note with no reported issues' });
        assert.equal(result.success, expectedSuccess);
        if (expectedSuccess) assert.deepEqual(result.data, []);
      }
    } finally { global.fetch = originalFetch; }
    const detached = await api.handlers.get('issues:update')({}, { id: linkedIssue.data.id, noteId: null });
    assert.equal(detached.success, true, detached.error);
    assert.equal(detached.data.noteId, null);
    assert.equal(detached.data.appId, 2);
    await api.handlers.get('notes:delete')({}, note.data.id);
    assert.equal(db.prepare('SELECT note_id FROM issues WHERE id=?').get(issue.data.id).note_id, null);
    assert.deepEqual(db.pragma('foreign_key_check'), []);
    db.close();
    console.log(`PASS ${mode}: migration, note links, scope inheritance, both AI extraction routes and deletion`);
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
