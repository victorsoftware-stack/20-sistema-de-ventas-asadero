import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type AppDatabase = ReturnType<typeof drizzleNeon<typeof schema>>;

let cachedDb: AppDatabase | null = null;

function isLocalPostgresUrl(url: string): boolean {
  return (
    process.env.DB_DRIVER === "pg" ||
    url.includes("localhost") ||
    url.includes("127.0.0.1") ||
    url.includes("@postgres:")
  );
}

export function getDb(): AppDatabase {
  if (!cachedDb) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error(
        "DATABASE_URL is not configured. Check .env.local or Vercel environment variables."
      );
    }

    if (isLocalPostgresUrl(databaseUrl)) {
      const pool = new Pool({ connectionString: databaseUrl });
      cachedDb = drizzlePg(pool, { schema }) as unknown as AppDatabase;
    } else {
      const sql = neon(databaseUrl);
      cachedDb = drizzleNeon(sql, { schema });
    }
  }
  return cachedDb;
}
