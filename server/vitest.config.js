import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { defineConfig } from 'vitest/config';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl || testDatabaseUrl === process.env.DATABASE_URL) {
  // The API tests empty the tables, so they must never point at real data.
  throw new Error('Set TEST_DATABASE_URL to a separate database. See .env.example.');
}

export default defineConfig({
  test: {
    env: { DATABASE_URL: testDatabaseUrl, JWT_SECRET: 'test-secret', APP_TIMEZONE: 'Asia/Kolkata' },
  },
});
