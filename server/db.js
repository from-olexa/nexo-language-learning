import pg from 'pg';

// DATABASE_URL is provided by Railway (Postgres service -> Variables -> DATABASE_URL).
// Inside Railway's private network SSL is not used; set DATABASE_SSL=true only for a public proxy URL.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

export async function initSchema() {
  await pool.query(`
    create table if not exists users (
      id          text primary key,
      email       text,
      name        text,
      picture     text,
      created_at  timestamptz not null default now(),
      last_login  timestamptz not null default now()
    );

    create table if not exists records (
      user_id     text not null references users(id) on delete cascade,
      store       text not null,
      id          text not null,
      data        jsonb not null,
      updated_at  timestamptz not null default now(),
      primary key (user_id, store, id)
    );
  `);
}
