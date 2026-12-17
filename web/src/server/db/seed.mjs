import { randomBytes, scryptSync } from 'node:crypto';
import pg from 'pg';

const { Pool } = pg;

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function seed() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is missing. Set it in web/.env before running db:seed.');
  }

  const email = (process.env.INITIAL_ADMIN_EMAIL || 'admin@masharee3y.local').trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD || 'admin123456';
  const name = (process.env.INITIAL_ADMIN_NAME || 'المسؤول').trim();

  const pool = new Pool({ connectionString: databaseUrl });

  try {
    const passwordHash = hashPassword(password);
    const createdAt = new Date().toISOString();

    const result = await pool.query(
      `
      INSERT INTO users (email, name, password_hash, created_at)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO UPDATE
      SET name = EXCLUDED.name,
          password_hash = EXCLUDED.password_hash
      RETURNING id, email, name;
      `,
      [email, name, passwordHash, createdAt]
    );

    const user = result.rows[0];
    console.log(`Seeded admin user: id=${user.id}, email=${user.email}, name=${user.name}`);
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err.message || err);
  process.exit(1);
});
