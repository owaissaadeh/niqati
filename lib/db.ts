import { mkdirSync } from "node:fs";
import path from "node:path";
import { SCHEMA } from "./schema";

/**
 * طبقة رفيعة فوق PostgreSQL.
 * مع DATABASE_URL بنستخدم خادم Postgres حقيقي، وبدونه بنستخدم PGlite (نفس Postgres داخل العملية)
 * عشان المشروع يشتغل محليًا بدون أي تجهيز.
 */
export type Row = Record<string, any>;
export interface Q {
  <T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]>;
}
interface Driver {
  q: Q;
  tx<T>(fn: (q: Q) => Promise<T>): Promise<T>;
}

async function pgDriver(url: string): Promise<Driver> {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({ connectionString: url, max: 5 });
  const boot = await pool.connect();
  try {
    // قفل حتى ما يتزاحم أكثر من خادم على إنشاء الجداول بنفس اللحظة.
    await boot.query("select pg_advisory_lock(728411)");
    await boot.query(SCHEMA);
    await boot.query("select pg_advisory_unlock(728411)");
  } finally {
    boot.release();
  }
  return {
    q: async (sql, params = []) => (await pool.query(sql, params as any[])).rows as any,
    async tx(fn) {
      const c = await pool.connect();
      try {
        await c.query("begin");
        const out = await fn(async (sql, params = []) => (await c.query(sql, params as any[])).rows as any);
        await c.query("commit");
        return out;
      } catch (e) {
        await c.query("rollback").catch(() => {});
        throw e;
      } finally {
        c.release();
      }
    },
  };
}

async function liteDriver(): Promise<Driver> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pg");
  if (!dir.startsWith("memory://")) mkdirSync(dir, { recursive: true });
  const db = new PGlite(dir);
  await db.exec(SCHEMA);
  return {
    q: async (sql, params = []) => (await db.query(sql, params as any[])).rows as any,
    tx: (fn) => db.transaction((t) => fn(async (sql, params = []) => (await t.query(sql, params as any[])).rows as any)) as any,
  };
}

const g = globalThis as unknown as { __db?: Promise<Driver> };
function driver(): Promise<Driver> {
  if (!g.__db) {
    const url = process.env.DATABASE_URL;
    // القرص على Railway وVercel مؤقت، فبدون قاعدة خارجية بتضيع بيانات الزباين مع كل نشر.
    if (!url && (process.env.VERCEL || process.env.RAILWAY_ENVIRONMENT_ID || process.env.RAILWAY_ENVIRONMENT_NAME)) throw new Error("DATABASE_URL مطلوب في بيئة الإنتاج");
    g.__db = (url ? pgDriver(url) : liteDriver()).catch((e) => {
      g.__db = undefined;
      throw e;
    });
  }
  return g.__db;
}

export const q: Q = async (sql, params) => (await driver()).q(sql, params);
export const tx = async <T>(fn: (q: Q) => Promise<T>): Promise<T> => (await driver()).tx(fn);

/** بترجع true إذا المحاولة مسموحة ضمن الحد. */
export async function allow(key: string, max: number, windowSec: number): Promise<boolean> {
  await q("delete from rate_hits where at < now() - interval '1 day'");
  await q("insert into rate_hits(key) values ($1)", [key]);
  const [r] = await q<{ n: number }>(
    "select count(*)::int n from rate_hits where key=$1 and at > now() - make_interval(secs => $2)",
    [key, windowSec],
  );
  return r.n <= max;
}
