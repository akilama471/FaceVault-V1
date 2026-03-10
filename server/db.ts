import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { neon, neonConfig } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Get database type from environment variable, default to 'local'
const databaseType = process.env.DATABASE_TYPE || 'local';

let db: ReturnType<typeof drizzle> | ReturnType<typeof drizzleNeon>;

if (databaseType === 'neon') {
  // Neon.tech database configuration
  neonConfig.fetchConnectionCache = true;
  const neonClient = neon(process.env.DATABASE_URL);
  db = drizzleNeon(neonClient, { schema });
  console.log('Using Neon.tech database');
} else {
  // Local PostgreSQL database configuration
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  db = drizzle({ client: pool, schema });
  console.log('Using local PostgreSQL database');
}

export { db };