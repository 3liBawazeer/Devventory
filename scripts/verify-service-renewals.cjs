// ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/verify-service-renewals.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');

async function main() {
  const root = path.resolve(__dirname, '..');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'devventory-renewals-'));
  const result = await esbuild.build({
    stdin: { contents: `
      export { initDatabase, getDb } from './src/main/database/client';
      export { ServiceRepository } from './src/main/features/services/service.repository';
      export { ServiceRenewalRepository } from './src/main/features/services/service-renewal.repository';
      export { ServiceRenewalService } from './src/main/features/services/service-renewal.service';
      export * from './src/shared/features/services/service-renewal';
      export * from './src/shared/features/services/service.schema';
      export { formatDate } from './src/renderer/lib/formatters';
      export { serviceRenewalReminders } from './src/main/database/schema';
      export { Notification, powerMonitor } from 'electron';
    `, resolveDir: root, loader: 'ts' },
    bundle: true, write: false, platform: 'node', format: 'cjs', external: ['better-sqlite3'],
    plugins: [{ name: 'electron-fixture', setup(build) {
      build.onResolve({ filter: /^electron$/ }, () => ({ path: 'electron', namespace: 'fixture' }));
      build.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ loader: 'js', contents: `
        import { EventEmitter } from 'node:events';
        export const app = { getPath: () => ${JSON.stringify(directory)}, getLocale: () => 'ar' };
        export const powerMonitor = new EventEmitter();
        export class Notification extends EventEmitter {
          static supported = true;
          static fail = false;
          static shown = [];
          static isSupported() { return this.supported; }
          constructor(options) { super(); this.options = options; }
          show() {
            if (Notification.fail) this.emit('failed', {}, 'Fixture delivery failure');
            else { Notification.shown.push(this); this.emit('show'); }
          }
          close() { this.emit('close'); }
        }
      ` }));
    }}],
  });
  function load() {
    const compiled = new Module(path.join(root, 'renewals-test.cjs'), module);
    compiled.filename = path.join(root, 'renewals-test.cjs');
    compiled.paths = module.paths;
    compiled._compile(result.outputFiles[0].text, compiled.filename);
    compiled.exports.initDatabase();
    return compiled.exports;
  }
  const api = load();
  const { renewalDaysRemaining: days, needsRenewal, createServiceSchema, ServiceRepository: repo } = api;
  for (const tz of ['Asia/Aden', 'America/Los_Angeles', 'Pacific/Kiritimati']) {
    process.env.TZ = tz;
    const localNow = new Date(2026, 9, 1, 23, 59);
    assert.equal(days('2026-10-01', localNow), 0);
    assert.equal(api.formatDate('2026-10-01', 'en'), 'Oct 1, 2026');
    assert.equal(days('2026-10-16', localNow), 15);
    assert.equal(days('2026-10-17', localNow), 16);
    assert.equal(days('2026-09-30', localNow), -1);
    assert.equal(days('2026-10-16T00:00:00.000Z', localNow), 15);
  }
  process.env.TZ = 'America/New_York';
  assert.equal(days('2026-03-09', new Date(2026, 2, 7, 23)), 2); // DST starts
  assert.equal(days('2026-11-02', new Date(2026, 9, 31, 23)), 2); // DST ends
  process.env.TZ = 'Asia/Aden';
  const today = new Date(2026, 9, 1, 12);
  for (const value of ['', 'broken', '2026-02-30', '2026-13-01']) assert.equal(days(value, today), null);
  assert.ok(needsRenewal({ status: 'active', renewalDate: '2026-10-16' }, today));
  assert.ok(needsRenewal({ status: 'expired', renewalDate: '2026-09-30' }, today));
  assert.ok(!needsRenewal({ status: 'cancelled', renewalDate: '2026-10-01' }, today));
  assert.ok(!needsRenewal({ status: 'active', renewalDate: '2026-10-17' }, today));
  assert.ok(!needsRenewal({ status: 'active', renewalDate: null }, today));
  const input = { projectId: null, serviceName: 'Fixture', cost: 1, billingCycle: 'daily' };
  for (const billingCycle of ['daily', 'monthly', 'yearly', 'other', 'one_time', 'free']) {
    assert.ok(createServiceSchema.safeParse({ ...input, billingCycle, renewalDate: '2028-02-29' }).success);
  }
  assert.ok(!createServiceSchema.safeParse({ ...input, renewalDate: '2026-02-29' }).success);
  assert.ok(!createServiceSchema.safeParse({ ...input, billingCycle: 'invalid' }).success);
  assert.ok(api.updateServiceSchema.safeParse({ id: 1, renewalDate: '' }).success);

  const create = (name, renewalDate, extra = {}) => repo.create({ ...input, serviceName: name, renewalDate, ...extra });
  const due = await create('Within 15', '2026-10-16');
  const dueToday = await create('Today', '2026-10-01', { billingCycle: 'other' });
  await create('Overdue', '2026-09-30', { status: 'expired' });
  await create('Cancelled', '2026-10-01', { status: 'cancelled' });
  await create('Later', '2026-10-17');
  await create('No date', '');
  assert.equal((await repo.getById(due.id)).billingCycle, 'daily');
  assert.equal((await api.ServiceRenewalRepository.getDue(today)).length, 3);
  const expenses = await repo.calculateExpenses();
  assert.deepEqual(expenses, { monthly: 91.25, yearly: 1095 });

  const check = async (service, date = today) => {
    await service.check(date);
    await new Promise(setImmediate); // Flush persisted show-event handlers.
  };
  await Promise.all([check(api.ServiceRenewalService), check(api.ServiceRenewalService)]);
  assert.equal(api.Notification.shown.length, 3);
  assert.ok(api.Notification.shown.some(n => n.options.body.includes('متبقي 15 يوم')));
  assert.ok(api.Notification.shown.some(n => n.options.body.includes('مستحق اليوم')));
  assert.ok(api.Notification.shown.some(n => n.options.body.includes('متأخر منذ 1 يوم')));
  api.Notification.shown.forEach(n => n.close());
  await check(api.ServiceRenewalService);
  assert.equal(api.Notification.shown.length, 3);

  const restarted = load();
  await check(restarted.ServiceRenewalService);
  assert.equal(restarted.Notification.shown.length, 0, 'Restart must not duplicate delivered reminders');
  await repo.update({ id: due.id, renewalDate: '2026-10-15' });
  await check(restarted.ServiceRenewalService);
  assert.equal(restarted.Notification.shown.length, 1, 'New renewal date permits a reminder');
  await check(restarted.ServiceRenewalService, new Date(2026, 9, 2, 12));
  assert.equal(restarted.Notification.shown.length, 5, 'Next day includes newly eligible 15-day boundary');
  await repo.update({ id: due.id, status: 'cancelled' });
  await repo.update({ id: dueToday.id, renewalDate: '' });
  assert.equal((await api.ServiceRenewalRepository.getDue(today)).length, 1);

  const failed = await create('Retry delivery', '2026-10-01');
  restarted.Notification.fail = true;
  const originalError = console.error;
  console.error = () => {};
  try { await check(restarted.ServiceRenewalService); }
  finally { console.error = originalError; }
  let reminders = await api.getDb().select().from(api.serviceRenewalReminders);
  assert.ok(!reminders.some(r => r.serviceId === failed.id), 'Failed delivery must not be recorded');
  restarted.Notification.fail = false;
  await check(restarted.ServiceRenewalService);
  reminders = await api.getDb().select().from(api.serviceRenewalReminders);
  assert.ok(reminders.some(r => r.serviceId === failed.id));
  await repo.delete(failed.id);
  reminders = await api.getDb().select().from(api.serviceRenewalReminders);
  assert.ok(!reminders.some(r => r.serviceId === failed.id), 'Deleting a service removes its reminder record');

  restarted.Notification.supported = false;
  const beforeUnsupported = restarted.Notification.shown.length;
  await check(restarted.ServiceRenewalService, new Date(2026, 9, 3));
  assert.equal(restarted.Notification.shown.length, beforeUnsupported);
  let intervalCallback;
  let cleared = false;
  const originalSetInterval = global.setInterval;
  const originalClearInterval = global.clearInterval;
  global.setInterval = (callback, delay) => { assert.equal(delay, 60_000); intervalCallback = callback; return { unref() {} }; };
  global.clearInterval = () => { cleared = true; };
  try {
    restarted.ServiceRenewalService.start(() => {});
    restarted.ServiceRenewalService.start(() => {});
    assert.equal(restarted.powerMonitor.listenerCount('resume'), 1);
    assert.equal(typeof intervalCallback, 'function');
    restarted.powerMonitor.emit('resume');
    intervalCallback();
    restarted.ServiceRenewalService.stop();
    assert.ok(cleared);
    assert.equal(restarted.powerMonitor.listenerCount('resume'), 0);
  } finally {
    global.setInterval = originalSetInterval;
    global.clearInterval = originalClearInterval;
  }
  api.ServiceRenewalService.stop();
  console.log('PASS renewal boundaries, timezones/DST, validation, storage, daily plans, notification delivery/retry, restart deduplication, cancellation, deletion and lifecycle.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
