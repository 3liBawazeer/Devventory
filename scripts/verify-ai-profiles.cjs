// Run with ELECTRON_RUN_AS_NODE=1 electron scripts/verify-ai-profiles.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const Database = require('better-sqlite3');
const esbuild = require('esbuild');

async function main() {
  const root = path.resolve(__dirname, '..');
  for (const encrypted of [false, true]) {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'devventory-ai-'));
    fs.mkdirSync(path.join(directory, 'database'));
    const db = new Database(path.join(directory, 'database/app.db'));
    db.exec(`CREATE TABLE ai_keys (provider TEXT PRIMARY KEY, model TEXT NOT NULL, api_key_encrypted TEXT);
      CREATE TABLE ai_settings (id INTEGER PRIMARY KEY, provider TEXT NOT NULL, model TEXT NOT NULL, api_key_encrypted TEXT);`);
    const legacyKey = encrypted ? Buffer.from('encrypted:legacy-secret').toString('base64') : 'legacy-secret';
    db.prepare('INSERT INTO ai_keys VALUES (?, ?, ?)').run('deepseek', 'legacy-model', legacyKey);
    db.prepare('INSERT INTO ai_settings VALUES (1, ?, ?, ?)').run('gemini', 'legacy-gemini', legacyKey);
    const result = await esbuild.build({
      stdin: { contents: `export { initDatabase } from './src/main/database/client'; export { AiRepository } from './src/main/features/ai/ai.repository'; export { AiService } from './src/main/features/ai/ai.service';`, resolveDir: root, loader: 'ts' },
      bundle: true, write: false, platform: 'node', format: 'cjs', external: ['better-sqlite3'],
      plugins: [{ name: 'electron-fixture', setup(build) {
        build.onResolve({ filter: /^electron$/ }, () => ({ path: 'electron', namespace: 'fixture' }));
        build.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ loader: 'js', contents: `
          export const app = { getPath: () => ${JSON.stringify(directory)} };
          export const safeStorage = {
            isEncryptionAvailable: () => ${encrypted},
            encryptString: value => Buffer.from('encrypted:' + value),
            decryptString: value => { const text = value.toString(); if (!text.startsWith('encrypted:')) throw new Error('Invalid cipher'); return text.slice(10); }
          };` }));
      }}],
    });
    function load() {
      const compiled = new Module(path.join(root, 'ai-profile-test.cjs'), module);
      compiled.filename = path.join(root, 'ai-profile-test.cjs'); compiled.paths = module.paths;
      compiled._compile(result.outputFiles[0].text, compiled.filename);
      compiled.exports.initDatabase(); return compiled.exports;
    }
    const { AiRepository: repo, AiService: service } = load();
    assert.equal((await repo.getOverview()).profiles.length, 2);
    assert.equal((await repo.getProfile('legacy-deepseek')).apiKey, 'legacy-secret');
    assert.equal((await repo.getProfile('legacy-gemini')).apiKey, 'legacy-secret');
    await repo.saveSettings({ name: 'Work', provider: 'openai', model: 'model-a', apiKey: 'key-a' });
    await repo.saveSettings({ name: 'Personal', provider: 'openai', model: 'model-b', apiKey: 'key-b' });
    let overview = await repo.getOverview();
    const a = overview.profiles.find(p => p.name === 'Work');
    const b = overview.profiles.find(p => p.name === 'Personal');
    assert.ok(a.id !== b.id);
    assert.ok(!JSON.stringify(overview).includes('key-a'));
    assert.ok(!JSON.stringify(overview).includes('apiKeyEncrypted'));
    await repo.saveSettings({ ...a, name: 'Renamed', apiKey: '' });
    assert.equal((await repo.getProfile(a.id)).apiKey, 'key-a');
    await assert.rejects(repo.saveSettings({ ...a, provider: 'gemini', apiKey: '' }));
    await assert.rejects(repo.saveSettings({ name: 'No key', provider: 'openai', model: 'model', apiKey: '   ' }));
    const originalFetch = global.fetch;
    let calls = 0;
    global.fetch = async (url, options) => {
      calls++;
      assert.equal(url, 'https://api.openai.com/v1/responses');
      assert.equal(options.headers.Authorization, 'Bearer key-b');
      assert.equal(JSON.parse(options.body).model, 'model-b');
      return { ok: true, json: async () => ({ output: [{ content: [{ type: 'output_text', text: '{"tasks":[]}' }] }] }) };
    };
    try {
      assert.deepEqual(await service.extract('tasks', { profileId: b.id, provider: 'gemini', model: 'wrong', noteContent: 'Example note content' }), []);
      assert.equal(calls, 1);
      await repo.deleteProfile(b.id);
      await assert.rejects(service.extract('tasks', { profileId: b.id, noteContent: 'Example note content' }));
      await assert.rejects(service.extract('tasks', { noteContent: 'Example note content' }));
      assert.equal(calls, 1);
    } finally { global.fetch = originalFetch; }
    await repo.deleteProfile('legacy-deepseek');
    const reloaded = load();
    overview = await reloaded.AiRepository.getOverview();
    assert.ok(!overview.profiles.some(p => p.id === 'legacy-deepseek' || p.id === b.id));
    assert.equal((await reloaded.AiRepository.getProfile(a.id)).apiKey, 'key-a');
    db.close();
    console.log(`AI profile migration, isolation, extraction and persistence passed (encryption: ${encrypted}).`);
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
