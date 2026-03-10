import { config } from 'dotenv';
config();

import { Pool } from 'pg';
import { neon, neonConfig } from '@neondatabase/serverless';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';

async function testDatabaseConnection() {
  console.log('Testing database configuration...');
  
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not set');
    return;
  }

  const databaseType = process.env.DATABASE_TYPE || 'local';
  console.log(`Database type: ${databaseType}`);

  try {
    if (databaseType === 'neon') {
      console.log('Testing Neon.tech connection...');
      neonConfig.fetchConnectionCache = true;
      const neonClient = neon(process.env.DATABASE_URL);
      
      // Test the connection with a simple query
      const result = await neonClient('SELECT 1 as test');
      console.log('Neon.tech connection successful:', result);
    } else {
      console.log('Testing local PostgreSQL connection...');
      const pool = new Pool({ connectionString: process.env.DATABASE_URL });
      
      // Test the connection with a simple query
      const client = await pool.connect();
      const result = await client.query('SELECT 1 as test');
      console.log('Local PostgreSQL connection successful:', result.rows);
      
      client.release();
      await pool.end();
    }
  } catch (error) {
    console.error('Database connection failed:', error);
  }
}

testDatabaseConnection();