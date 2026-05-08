import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { drizzle as drizzleSQLite } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import * as schema from './schema';
import * as localSchema from './local-schema';

// 1. Remote NeonDB (Cloud)
const sql = neon(process.env.EXPO_PUBLIC_DATABASE_URL!);
export const db = drizzleNeon(sql, { schema });

// 2. Local SQLite (Offline)
export const expoDb = openDatabaseSync('pezanura.db');
export const localDb = drizzleSQLite(expoDb, { schema: localSchema });

// Manual Table Creation (Ensures offline works immediately)
let isInitialized = false;
export async function initializeLocalDb() {
  if (isInitialized) return;
  try {
    expoDb.execSync(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT,
        avatar_url TEXT,
        created_at INTEGER
      );
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT NOT NULL DEFAULT 'todo',
        priority TEXT NOT NULL DEFAULT 'medium',
        due_date INTEGER,
        created_at INTEGER
      );
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        category TEXT,
        ai_summary TEXT,
        created_at INTEGER,
        updated_at INTEGER
      );
      CREATE TABLE IF NOT EXISTS chats (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        created_at INTEGER
      );
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chat_id INTEGER NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at INTEGER
      );
      -- Insert a default chat if none exists
      INSERT OR IGNORE INTO chats (id, user_id, title, created_at) VALUES (1, 1, 'Pezanura AI', strftime('%s', 'now'));
    `);
    isInitialized = true;
    console.log('Local DB Initialized successfully');
  } catch (error) {
    console.error('Local DB Initialization failed:', error);
    throw error;
  }
}
