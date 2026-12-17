import { migrateGeneralItems } from './migrations/general-items';
import { app } from 'electron';
import path from 'path';
import fs from 'fs';
import Database from 'better-sqlite3';
import { drizzle, BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';

let sqliteDb: Database.Database | null = null;
let db: BetterSQLite3Database<typeof schema> | null = null;

export function getDatabasePath(): string {
  const userDataPath = app.getPath('userData');
  const dbDir = path.join(userDataPath, 'database');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  return path.join(dbDir, 'app.db');
}

export function initDatabase(): BetterSQLite3Database<typeof schema> {
  if (db) return db;

  const dbPath = getDatabasePath();
  console.log('📦 Initializing SQLite Database at:', dbPath);

  sqliteDb = new Database(dbPath);
  sqliteDb.pragma('journal_mode = WAL');
  sqliteDb.pragma('foreign_keys = ON');

  db = drizzle(sqliteDb, { schema });

  // Execute Table Creation DDLs to ensure schema is initialized on first boot
  createTablesIfNotExist(sqliteDb);

  return db;
}

export function getDb(): BetterSQLite3Database<typeof schema> {
  if (!db) {
    return initDatabase();
  }
  return db;
}

function createTablesIfNotExist(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      priority TEXT NOT NULL DEFAULT 'medium',
      folder_path TEXT,
      live_url TEXT,
      staging_url TEXT,
      documentation_url TEXT,
      client_name TEXT,
      client_company TEXT,
      client_phone TEXT,
      client_email TEXT,
      agreed_amount REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'USD',
      delivery_date TEXT,
      credentials_reference TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      last_activity_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS technologies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      category TEXT,
      icon_name TEXT
    );

    CREATE TABLE IF NOT EXISTS project_technologies (
      project_id INTEGER NOT NULL,
      technology_id INTEGER NOT NULL,
      PRIMARY KEY (project_id, technology_id),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (technology_id) REFERENCES technologies(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS services_list (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER,
      service_name TEXT NOT NULL,
      provider TEXT,
      email_account TEXT,
      plan_name TEXT,
      cost REAL NOT NULL DEFAULT 0.0,
      currency TEXT NOT NULL DEFAULT 'USD',
      billing_cycle TEXT NOT NULL DEFAULT 'monthly',
      renewal_date TEXT,
      dashboard_url TEXT,
      local_folder_path TEXT,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS issues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'open',
      priority TEXT NOT NULL DEFAULT 'high',
      severity TEXT NOT NULL DEFAULT 'medium',
      resolution TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      resolved_at TEXT,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER,
      title TEXT NOT NULL,
      content TEXT,
      content_html TEXT,
      images_json TEXT,
      note_type TEXT NOT NULL DEFAULT 'general',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER,
      note_id INTEGER,
      issue_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      line_number INTEGER,
      status TEXT NOT NULL DEFAULT 'todo',
      priority TEXT NOT NULL DEFAULT 'medium',
      due_date TEXT,
      completed_at TEXT,
      position INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE SET NULL,
      FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS project_links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'custom',
      created_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT
    );

    CREATE TABLE IF NOT EXISTS entity_tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tag_id INTEGER NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id INTEGER NOT NULL,
      FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER,
      action_type TEXT NOT NULL,
      entity_type TEXT,
      entity_id INTEGER,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS project_apps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      app_type TEXT NOT NULL DEFAULT 'web',
      folder_path TEXT,
      port INTEGER,
      dev_url TEXT,
      live_url TEXT,
      repo_url TEXT,
      run_command TEXT,
      tech_stack TEXT,
      notes TEXT,
      current_branch TEXT,
      production_branch TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS service_apps (
      service_id INTEGER NOT NULL,
      app_id INTEGER NOT NULL,
      PRIMARY KEY (service_id, app_id),
      FOREIGN KEY (service_id) REFERENCES services_list(id) ON DELETE CASCADE,
      FOREIGN KEY (app_id) REFERENCES project_apps(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ai_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      provider TEXT NOT NULL DEFAULT 'openai',
      api_key_encrypted TEXT,
      model TEXT NOT NULL DEFAULT 'gpt-4o-mini'
    );

    CREATE TABLE IF NOT EXISTS ai_keys (
      provider TEXT PRIMARY KEY,
      api_key_encrypted TEXT,
      model TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quick_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      content TEXT NOT NULL,
      project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
      app_id INTEGER REFERENCES project_apps(id) ON DELETE SET NULL,
      priority TEXT NOT NULL DEFAULT 'medium',
      position INTEGER NOT NULL DEFAULT 0,
      is_done INTEGER NOT NULL DEFAULT 0,
      is_pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS quick_notes_project_app_idx ON quick_notes(project_id, app_id);
  `);

  // Migrate saved connections once. Deleted profiles must not reappear on restart.
  const hasProfiles = sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'ai_profiles'").get();
  if (!hasProfiles) {
    sqlite.transaction(() => {
      sqlite.exec(`CREATE TABLE ai_profiles (id TEXT PRIMARY KEY, name TEXT NOT NULL, provider TEXT NOT NULL, model TEXT NOT NULL, api_key_encrypted TEXT NOT NULL);
        INSERT INTO ai_profiles SELECT 'legacy-' || provider, provider || ' · ' || model, provider, model, api_key_encrypted FROM ai_keys WHERE COALESCE(api_key_encrypted, '') != '';
        INSERT OR IGNORE INTO ai_profiles SELECT 'legacy-' || provider, provider || ' · ' || model, provider, model, api_key_encrypted FROM ai_settings WHERE COALESCE(api_key_encrypted, '') != '';`);
    })();
  }

  migrateGeneralItems(sqlite);

  sqlite.exec(`CREATE TABLE IF NOT EXISTS service_renewal_reminders (
    service_id INTEGER PRIMARY KEY REFERENCES services_list(id) ON DELETE CASCADE,
    renewal_date TEXT NOT NULL,
    notified_on TEXT NOT NULL
  );`);

  const issueColumns = sqlite.pragma('table_info(issues)') as { name: string }[];
  if (!issueColumns.some((column) => column.name === 'note_id')) {
    sqlite.exec('ALTER TABLE issues ADD COLUMN note_id INTEGER REFERENCES notes(id) ON DELETE SET NULL');
  }
  sqlite.exec('CREATE INDEX IF NOT EXISTS issues_note_link ON issues(note_id)');

  // Add nullable application scope without changing existing project-wide records.
  for (const table of ['tasks', 'issues', 'notes', 'services_list']) {
    const columns = sqlite.pragma(`table_info(${table})`) as { name: string }[];
    if (!columns.some((column) => column.name === 'app_id')) {
      sqlite.exec(`ALTER TABLE ${table} ADD COLUMN app_id INTEGER REFERENCES project_apps(id) ON DELETE SET NULL`);
    }
    sqlite.exec(`
      CREATE INDEX IF NOT EXISTS ${table}_app_scope ON ${table}(project_id, app_id);
      CREATE TRIGGER IF NOT EXISTS ${table}_app_scope_insert BEFORE INSERT ON ${table}
      WHEN NEW.app_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM project_apps WHERE id = NEW.app_id AND project_id = NEW.project_id)
      BEGIN SELECT RAISE(ABORT, 'التطبيق لا ينتمي إلى المشروع المحدد'); END;
      CREATE TRIGGER IF NOT EXISTS ${table}_app_scope_update BEFORE UPDATE OF app_id, project_id ON ${table}
      WHEN NEW.app_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM project_apps WHERE id = NEW.app_id AND project_id = NEW.project_id)
      BEGIN SELECT RAISE(ABORT, 'التطبيق لا ينتمي إلى المشروع المحدد'); END;
    `);
  }
  sqlite.exec(`
    CREATE TRIGGER IF NOT EXISTS service_apps_project_insert BEFORE INSERT ON service_apps
    WHEN NOT EXISTS (SELECT 1 FROM services_list s JOIN project_apps a ON a.project_id = s.project_id WHERE s.id = NEW.service_id AND a.id = NEW.app_id)
    BEGIN SELECT RAISE(ABORT, 'التطبيق لا ينتمي إلى مشروع الخدمة'); END;
  `);

  // Ensure columns and junction tables exist in existing database
  try {
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS service_apps (
        service_id INTEGER NOT NULL,
        app_id INTEGER NOT NULL,
        PRIMARY KEY (service_id, app_id),
        FOREIGN KEY (service_id) REFERENCES services_list(id) ON DELETE CASCADE,
        FOREIGN KEY (app_id) REFERENCES project_apps(id) ON DELETE CASCADE
      );
      INSERT OR IGNORE INTO service_apps (service_id, app_id)
      SELECT id, app_id FROM services_list WHERE app_id IS NOT NULL;
    `);

    const projectsInfo = sqlite.pragma('table_info(projects)') as any[];
    if (!projectsInfo.some((col: any) => col.name === 'folder_path')) {
      sqlite.exec(`ALTER TABLE projects ADD COLUMN folder_path TEXT;`);
    }
    const projectColumns: Record<string, string> = {
      client_name: 'TEXT',
      client_company: 'TEXT',
      client_phone: 'TEXT',
      client_email: 'TEXT',
      agreed_amount: 'REAL NOT NULL DEFAULT 0',
      paid_amount: 'REAL NOT NULL DEFAULT 0',
      currency: "TEXT NOT NULL DEFAULT 'USD'",
      delivery_date: 'TEXT',
      credentials_reference: 'TEXT',
    };
    for (const [name, definition] of Object.entries(projectColumns)) {
      if (!projectsInfo.some((col: any) => col.name === name)) {
        sqlite.exec(`ALTER TABLE projects ADD COLUMN ${name} ${definition};`);
      }
    }

    const appsInfo = sqlite.pragma('table_info(project_apps)') as any[];
    const appColumns: Record<string, string> = {
      current_branch: 'TEXT',
      production_branch: 'TEXT',
    };
    for (const [name, definition] of Object.entries(appColumns)) {
      if (!appsInfo.some((col: any) => col.name === name)) {
        sqlite.exec(`ALTER TABLE project_apps ADD COLUMN ${name} ${definition};`);
      }
    }

    const tasksInfo = sqlite.pragma('table_info(tasks)') as any[];
    if (!tasksInfo.some((col: any) => col.name === 'line_number')) {
      sqlite.exec(`ALTER TABLE tasks ADD COLUMN line_number INTEGER;`);
    }
    if (!tasksInfo.some((col: any) => col.name === 'position')) {
      sqlite.transaction(() => {
        sqlite.exec(`ALTER TABLE tasks ADD COLUMN position INTEGER NOT NULL DEFAULT 0;`);
        const rows = sqlite.prepare(`SELECT id, status FROM tasks ORDER BY status, created_at ASC, id ASC`).all() as Array<{ id: number; status: string }>;
        const nextPosition = new Map<string, number>();
        const update = sqlite.prepare(`UPDATE tasks SET position = ? WHERE id = ?`);
        for (const row of rows) {
          const position = nextPosition.get(row.status) || 0;
          update.run(position, row.id);
          nextPosition.set(row.status, position + 1);
        }
      })();
    }

    const notesInfo = sqlite.pragma('table_info(notes)') as any[];
    if (!notesInfo.some((col: any) => col.name === 'images_json')) {
      sqlite.exec(`ALTER TABLE notes ADD COLUMN images_json TEXT;`);
    }
    if (!notesInfo.some((col: any) => col.name === 'content_html')) {
      sqlite.exec(`ALTER TABLE notes ADD COLUMN content_html TEXT;`);
    }

    const servicesInfo = sqlite.pragma('table_info(services_list)') as any[];
    if (!servicesInfo.some((col: any) => col.name === 'local_folder_path')) {
      sqlite.exec(`ALTER TABLE services_list ADD COLUMN local_folder_path TEXT;`);
    }
    if (!servicesInfo.some((col: any) => col.name === 'app_id')) {
      sqlite.exec(`ALTER TABLE services_list ADD COLUMN app_id INTEGER;`);
    }

    const quickNotesInfo = sqlite.pragma('table_info(quick_notes)') as any[];
    if (!quickNotesInfo.some((col: any) => col.name === 'priority')) {
      sqlite.exec(`ALTER TABLE quick_notes ADD COLUMN priority TEXT NOT NULL DEFAULT 'medium';`);
    }
    if (!quickNotesInfo.some((col: any) => col.name === 'position')) {
      sqlite.exec(`ALTER TABLE quick_notes ADD COLUMN position INTEGER NOT NULL DEFAULT 0;`);
    }
  } catch (err) {
    console.error('Error verifying database schema columns:', err);
  }
}
