import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// One .env file at the project root is shared by the server and scripts.
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

export const config = {
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  port: Number(process.env.PORT) || 4000,
  timeZone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
};
