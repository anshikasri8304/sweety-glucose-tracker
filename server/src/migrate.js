import { migrate, pool } from './db.js';

await migrate();
await pool.end();
console.log('Database tables are ready.');
