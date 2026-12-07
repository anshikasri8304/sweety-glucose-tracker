import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { config } from './config.js';

// Return DATE columns as plain "YYYY-MM-DD" strings. The default converts them
// to JavaScript Date objects, which can shift the day between time zones.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

export async function migrate() {
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await pool.query(schema);
}
