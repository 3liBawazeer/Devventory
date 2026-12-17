import { Pool } from 'pg';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

const globalForDb = globalThis as unknown as {
  __pgPool?: Pool;
  __drizzleDb?: NodePgDatabase<typeof schema>;
};

export function getDatabaseUrl(): string {
  return process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/masharee3y';
}

export function getDb(): NodePgDatabase<typeof schema> {
  if (globalForDb.__drizzleDb) {
    return globalForDb.__drizzleDb;
  }

  const pool =
    globalForDb.__pgPool ??
    new Pool({
      connectionString: getDatabaseUrl(),
      max: 10,
    });

  const db = drizzle(pool, { schema });

  globalForDb.__pgPool = pool;
  globalForDb.__drizzleDb = db;

  return db;
}

export type AppDatabase = NodePgDatabase<typeof schema>;
