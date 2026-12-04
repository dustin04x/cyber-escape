import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'

// A stand-in for the Supabase database, in process. It is real Postgres (PGlite), but it is NOT
// Supabase: PostgREST, Auth, Realtime and the platform's own role setup are not there. The three
// roles below imitate the ones Supabase maps its keys to. These tests check the policy logic.

const ROOT = join(import.meta.dirname, '..', '..', '..', 'supabase')

export const migrationFiles = (): string[] =>
  readdirSync(join(ROOT, 'migrations'))
    .filter((f) => f.endsWith('.sql'))
    .sort()

export const readSql = (file: string): string => readFileSync(join(ROOT, file), 'utf8')

export type Role = 'anon' | 'authenticated' | 'service_role'

export interface Options {
  /** Apply supabase/seed.sql after the migrations. Default true. */
  seed?: boolean
  /** Create the supabase_realtime publication first, as Supabase has it. */
  publication?: boolean
}

export async function freshDb({ seed = true, publication = false }: Options = {}): Promise<PGlite> {
  const db = new PGlite()
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    -- Supabase gives new objects in public to all three roles. Imitate that so the migration's
    -- revokes are really tested.
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  `)
  if (publication) await db.exec('create publication supabase_realtime;')
  for (const f of migrationFiles()) await db.exec(readSql(join('migrations', f)))
  if (seed) await db.exec(readSql('seed.sql'))
  return db
}

/** Runs fn with the session role switched, and always switches back. */
export async function as<T>(db: PGlite, role: Role, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${role}`)
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
  }
}

/** The Postgres error code of a rejected promise, or null when it resolved. */
export async function errorCode(p: Promise<unknown>): Promise<string | null> {
  try {
    await p
    return null
  } catch (e) {
    return (e as { code?: string }).code ?? 'unknown'
  }
}

export const TABLES = ['exhibit_stats', 'gallery_items', 'ai_usage', 'burst_counters', 'feature_flags'] as const
