import type Database from 'better-sqlite3';
import fs from 'fs';

/** SQLite cannot remove NOT NULL in place. Rebuild only affected tables, atomically. */
export function migrateGeneralItems(sqlite: Database.Database) {
  const tables = ['tasks', 'issues', 'notes', 'services_list'].filter((table) => {
    const columns = sqlite.pragma(`table_info(${table})`) as { name: string; notnull: number }[];
    return columns.some((column) => column.name === 'project_id' && column.notnull === 1);
  });
  if (!tables.length) return;
  if (sqlite.name !== ':memory:') {
    const backupPath = `${sqlite.name}.before-general-items.backup`;
    if (!fs.existsSync(backupPath)) sqlite.prepare('VACUUM INTO ?').run(backupPath);
  }
  sqlite.pragma('foreign_keys = OFF');
  try {
    sqlite.transaction(() => {
      // Drop and restore triggers together: some reference a table being rebuilt.
      const triggers = sqlite.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'trigger' AND sql IS NOT NULL").all() as { name: string; sql: string }[];
      for (const trigger of triggers) sqlite.exec(`DROP TRIGGER "${trigger.name.replace(/"/g, '""')}"`);
      for (const table of tables) {
        const original = sqlite.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?").get(table) as { sql: string };
        const objects = sqlite.prepare("SELECT sql FROM sqlite_master WHERE tbl_name = ? AND type = 'index' AND sql IS NOT NULL").all(table) as { sql: string }[];
        const sequence = sqlite.prepare('SELECT seq FROM sqlite_sequence WHERE name = ?').get(table) as { seq: number } | undefined;
        const temporary = `${table}_general_migration`;
        const definition = original.sql
          .replace(/^(CREATE TABLE(?: IF NOT EXISTS)?\s+)(?:"[^"]+"|`[^`]+`|\[[^\]]+\]|\w+)/i, `$1${temporary}`)
          .replace(/\bproject_id\s+INTEGER\s+NOT NULL\b/i, 'project_id INTEGER');
        if (definition === original.sql || /\bproject_id\s+INTEGER\s+NOT NULL\b/i.test(definition)) throw new Error(`Cannot migrate ${table}`);
        sqlite.exec(definition);
        const columns = (sqlite.pragma(`table_info(${table})`) as { name: string }[])
          .map((column) => `"${column.name.replace(/"/g, '""')}"`).join(', ');
        sqlite.exec(`INSERT INTO ${temporary} (${columns}) SELECT ${columns} FROM ${table}`);
        sqlite.exec(`DROP TABLE ${table}`);
        sqlite.exec(`ALTER TABLE ${temporary} RENAME TO ${table}`);
        if (sequence) sqlite.prepare('UPDATE sqlite_sequence SET seq = MAX(seq, ?) WHERE name = ?').run(sequence.seq, table);
        for (const object of objects) sqlite.exec(object.sql);
      }
      for (const trigger of triggers) sqlite.exec(trigger.sql);
      const violations = sqlite.pragma('foreign_key_check') as unknown[];
      if (violations.length) throw new Error('General item migration failed foreign key verification');
    })();
  } finally {
    sqlite.pragma('foreign_keys = ON');
  }
}
