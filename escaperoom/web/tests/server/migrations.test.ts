// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { SEED_INVENTIONS, seedId } from '../../src/content/seed'
import { EXHIBIT_IDS } from '../../src/content/types'
import { as, errorCode, freshDb, migrationFiles, readSql, TABLES } from './pg'

// These tests run the real SQL on an in-process Postgres with stand-in roles.
// They check policy logic. They are not Supabase and prove nothing about its own role setup.

const FN_CALLS = [
  `select public.bump_exhibit_stat('crispr')`,
  `select public.ai_budget_reserve(10, 1000)`,
  `select public.ai_budget_add_tokens(5)`,
  `select public.burst_reserve('ask', 5, 60)`,
  `select public.report_gallery_item('00000000-0000-4000-8000-000000000101')`,
  `select public.publish_gallery_item('fr','n','p','l', array[0,0,0]::smallint[], 'paris', 'assembly', 100)`,
]

const countOf = async (db: PGlite, table: string) =>
  Number(((await db.query<{ n: string }>(`select count(*) as n from public.${table}`)).rows[0] as { n: string }).n)

describe('migrations and seed', () => {
  it('apply in order on an empty database, then the seed applies', async () => {
    expect(migrationFiles().length).toBeGreaterThanOrEqual(3)
    const db = await freshDb()
    expect(await countOf(db, 'exhibit_stats')).toBe(12)
    expect(await countOf(db, 'feature_flags')).toBe(3)
    expect(await countOf(db, 'gallery_items')).toBe(12)
  })

  it('applies the seed twice without error or duplicates', async () => {
    const db = await freshDb()
    await db.exec(readSql('seed.sql'))
    expect(await countOf(db, 'gallery_items')).toBe(12)
  })

  it('adds the two public tables to the realtime publication when it exists', async () => {
    const db = await freshDb({ publication: true })
    const r = await db.query<{ tablename: string }>(
      `select tablename from pg_publication_tables where pubname = 'supabase_realtime' order by tablename`,
    )
    expect(r.rows.map((x) => x.tablename)).toEqual(['exhibit_stats', 'gallery_items'])
  })

  it('runs without the realtime publication', async () => {
    await expect(freshDb({ publication: false })).resolves.toBeDefined()
  })
})

describe('row level security', () => {
  it('is enabled on every table of the public schema', async () => {
    const db = await freshDb()
    const r = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' order by c.relname`,
    )
    expect(r.rows.map((x) => x.relname).sort()).toEqual([...TABLES].sort())
    expect(r.rows.every((x) => x.relrowsecurity)).toBe(true)
  })

  it('anon sees only visible, unexpired gallery items', async () => {
    const db = await freshDb()
    await db.exec(`
      insert into public.gallery_items (lang,name,plaque,limit_text,parts,inspiration_id,origin,status)
        values ('fr','caché','p','l',array[0,0,0]::smallint[],'paris','assembly','hidden');
      insert into public.gallery_items (created_at,expires_at,lang,name,plaque,limit_text,parts,inspiration_id,origin)
        values (now() - interval '40 days', now() - interval '10 days','fr','expiré','p','l',array[0,0,0]::smallint[],'paris','assembly');
      insert into public.gallery_items (lang,name,plaque,limit_text,parts,inspiration_id,origin)
        values ('fr','visible','p','l',array[0,0,0]::smallint[],'paris','assembly');
    `)
    const names = await as(db, 'anon', async () =>
      (await db.query<{ name: string }>('select name from public.gallery_items')).rows.map((r) => r.name),
    )
    expect(names).toContain('visible')
    expect(names).not.toContain('caché')
    expect(names).not.toContain('expiré')
    expect(names).toHaveLength(13)
  })

  it('anon cannot insert, update or delete on any table (no grant)', async () => {
    const db = await freshDb()
    const touch = { exhibit_stats: 'kept_count = 0', gallery_items: `status = 'hidden'`, ai_usage: 'calls = 0', burst_counters: 'count = 0', feature_flags: 'enabled = false' }
    for (const t of TABLES) {
      for (const sql of [`insert into public.${t} default values`, `update public.${t} set ${touch[t]}`, `delete from public.${t}`]) {
        const code = await as(db, 'anon', () => errorCode(db.exec(sql)))
        expect(code, `${t}: ${sql}`).toBe('42501')
      }
    }
  })

  it('authenticated gets the same: read only, no writes', async () => {
    const db = await freshDb()
    expect(await as(db, 'authenticated', () => errorCode(db.exec(`delete from public.gallery_items`)))).toBe('42501')
    expect(await as(db, 'authenticated', () => errorCode(db.exec(`select * from public.ai_usage`)))).toBe('42501')
  })

  it('ai_usage and burst_counters cannot be read by the browser roles', async () => {
    const db = await freshDb()
    await db.query('select public.ai_budget_reserve(10, 1000)')
    await db.query(`select public.burst_reserve('ask', 5, 60)`)
    for (const t of ['ai_usage', 'burst_counters']) {
      expect(await as(db, 'anon', () => errorCode(db.query(`select * from public.${t}`))), t).toBe('42501')
    }
  })

  it('even if grants came back, policies still block writes and hide ai_usage and burst_counters', async () => {
    const db = await freshDb()
    await db.query('select public.ai_budget_reserve(10, 1000)')
    await db.query(`select public.burst_reserve('ask', 5, 60)`)
    await db.exec(`grant select, insert, update, delete on all tables in schema public to anon`)
    const before = Object.fromEntries(await Promise.all(TABLES.map(async (t) => [t, await countOf(db, t)] as const)))
    await as(db, 'anon', async () => {
      // No insert policy exists anywhere: the row is refused.
      expect(await errorCode(db.exec(`insert into public.exhibit_stats (exhibit_id, kept_count) values ('crispr', 99)`))).toBe('42501')
      expect(await errorCode(db.exec(`insert into public.feature_flags (key, enabled) values ('ai_enabled', false)`))).toBe('42501')
      expect(await errorCode(db.exec(
        `insert into public.gallery_items (lang,name,plaque,limit_text,parts,inspiration_id,origin) values ('fr','x','p','l',array[0,0,0]::smallint[],'paris','assembly')`,
      ))).toBe('42501')
      // No update or delete policy exists: no row is touched, no error.
      await db.exec(`update public.exhibit_stats set kept_count = 99`)
      await db.exec(`update public.feature_flags set enabled = false`)
      await db.exec(`delete from public.gallery_items`)
      await db.exec(`delete from public.exhibit_stats`)
      // No select policy on the two private tables: nothing comes back.
      expect((await db.query('select * from public.ai_usage')).rows).toHaveLength(0)
      expect((await db.query('select * from public.burst_counters')).rows).toHaveLength(0)
    })
    for (const t of TABLES) expect(await countOf(db, t), t).toBe(before[t])
    const stats = await db.query<{ n: string }>(`select count(*) as n from public.exhibit_stats where kept_count = 99`)
    expect(Number(stats.rows[0]?.n)).toBe(0)
    const flags = await db.query<{ n: string }>(`select count(*) as n from public.feature_flags where enabled = false`)
    expect(Number(flags.rows[0]?.n)).toBe(0)
  })

  it('exhibit_stats and feature_flags are readable by anon', async () => {
    const db = await freshDb()
    const stats = await as(db, 'anon', async () => (await db.query('select * from public.exhibit_stats')).rows)
    expect(stats).toHaveLength(12)
    const flags = await as(db, 'anon', async () => (await db.query('select * from public.feature_flags')).rows)
    expect(flags).toHaveLength(3)
  })

  it('the secret role reads but cannot write the tables directly', async () => {
    const db = await freshDb()
    expect(await as(db, 'service_role', async () => (await db.query('select * from public.ai_usage')).rows)).toEqual([])
    expect(await as(db, 'service_role', () => errorCode(db.exec(`delete from public.gallery_items`)))).toBe('42501')
  })

  it('collects no personal data: no column looks like an identifier', async () => {
    const db = await freshDb()
    const r = await db.query<{ table_name: string; column_name: string }>(
      `select table_name, column_name from information_schema.columns where table_schema = 'public'`,
    )
    const bad = /(^|_)(ip|user|email|session|visitor|device|agent|cookie|address|fingerprint|owner|author|account)(_|$)/
    expect(r.rows.filter((c) => bad.test(c.column_name))).toEqual([])
  })
})

describe('server-only functions', () => {
  it.each(FN_CALLS)('cannot be executed by anon or authenticated: %s', async (call) => {
    const db = await freshDb()
    for (const role of ['anon', 'authenticated'] as const) {
      expect(await as(db, role, () => errorCode(db.query(call))), role).toBe('42501')
    }
  })

  it('PUBLIC has no execute right on any of them', async () => {
    const db = await freshDb()
    const r = await db.query<{ proname: string; anon: boolean; auth: boolean; svc: boolean }>(
      `select p.proname,
         has_function_privilege('anon', p.oid, 'execute') as anon,
         has_function_privilege('authenticated', p.oid, 'execute') as auth,
         has_function_privilege('service_role', p.oid, 'execute') as svc
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' order by 1`,
    )
    expect(r.rows).toHaveLength(6)
    for (const f of r.rows) {
      expect(f.anon, f.proname).toBe(false)
      expect(f.auth, f.proname).toBe(false)
      expect(f.svc, f.proname).toBe(true)
    }
  })

  it('can be executed as the secret role', async () => {
    const db = await freshDb()
    await as(db, 'service_role', async () => {
      for (const call of FN_CALLS) await db.query(call)
    })
  })

  it('all are security definer with an empty search_path', async () => {
    const db = await freshDb()
    const r = await db.query<{ proname: string; prosecdef: boolean; proconfig: string[] | null }>(
      `select p.proname, p.prosecdef, p.proconfig from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'`,
    )
    for (const f of r.rows) {
      expect(f.prosecdef, f.proname).toBe(true)
      expect(f.proconfig, f.proname).toContain('search_path=""')
    }
  })
})

describe('spend caps and bursts', () => {
  it('ai_budget_reserve refuses at the call cap and counts exactly the cap', async () => {
    const db = await freshDb()
    const results: boolean[] = []
    for (let i = 0; i < 7; i++) {
      results.push((await db.query<{ ok: boolean }>('select public.ai_budget_reserve(3, 100000) as ok')).rows[0]!.ok)
    }
    expect(results).toEqual([true, true, true, false, false, false, false])
    const row = (await db.query<{ calls: number }>('select calls from public.ai_usage')).rows[0]
    expect(row?.calls).toBe(3)
  })

  it('ai_budget_reserve is atomic when calls are interleaved', async () => {
    // PGlite runs one statement at a time on one connection, so this shows the statement is correct
    // when many callers are queued at once. It does not show row locking between connections.
    const db = await freshDb()
    const all = await Promise.all(
      Array.from({ length: 25 }, () => db.query<{ ok: boolean }>('select public.ai_budget_reserve(10, 100000) as ok')),
    )
    expect(all.filter((r) => r.rows[0]?.ok).length).toBe(10)
  })

  it('refuses at the token cap, and tokens added after a call count', async () => {
    const db = await freshDb()
    expect((await db.query<{ ok: boolean }>('select public.ai_budget_reserve(100, 500) as ok')).rows[0]?.ok).toBe(true)
    await db.query('select public.ai_budget_add_tokens(499)')
    expect((await db.query<{ ok: boolean }>('select public.ai_budget_reserve(100, 500) as ok')).rows[0]?.ok).toBe(true)
    await db.query('select public.ai_budget_add_tokens(10)')
    expect((await db.query<{ ok: boolean }>('select public.ai_budget_reserve(100, 500) as ok')).rows[0]?.ok).toBe(false)
  })

  it('refuses a missing, zero or negative cap', async () => {
    const db = await freshDb()
    for (const args of ['0, 100', '10, 0', '-1, 100', 'null, 100', '10, null']) {
      expect((await db.query<{ ok: boolean }>(`select public.ai_budget_reserve(${args}) as ok`)).rows[0]?.ok, args).toBe(false)
    }
    expect(await countOf(db, 'ai_usage')).toBe(0)
  })

  it('burst_reserve stops at the limit per route and counts routes apart', async () => {
    const db = await freshDb()
    const ask = []
    for (let i = 0; i < 5; i++) ask.push((await db.query<{ ok: boolean }>(`select public.burst_reserve('ask', 3, 3600) as ok`)).rows[0]?.ok)
    expect(ask).toEqual([true, true, true, false, false])
    expect((await db.query<{ ok: boolean }>(`select public.burst_reserve('letter', 3, 3600) as ok`)).rows[0]?.ok).toBe(true)
    expect((await db.query<{ ok: boolean }>(`select public.burst_reserve('x', 0, 60) as ok`)).rows[0]?.ok).toBe(false)
  })

  it('burst_reserve forgets old windows', async () => {
    const db = await freshDb()
    await db.exec(`insert into public.burst_counters (window_start, route, count) values (now() - interval '5 days', 'old', 1)`)
    await db.query(`select public.burst_reserve('ask', 3, 60)`)
    const r = await db.query(`select 1 from public.burst_counters where route = 'old'`)
    expect(r.rows).toHaveLength(0)
  })
})

describe('collective memory and the room', () => {
  it('bump_exhibit_stat counts up, and refuses an unknown exhibit', async () => {
    const db = await freshDb()
    expect(Number((await db.query<{ n: string }>(`select public.bump_exhibit_stat('crispr') as n`)).rows[0]?.n)).toBe(1)
    expect(Number((await db.query<{ n: string }>(`select public.bump_exhibit_stat('crispr') as n`)).rows[0]?.n)).toBe(2)
    expect(await errorCode(db.query(`select public.bump_exhibit_stat('nope')`))).toBe('23514')
  })

  it('report_gallery_item hides an item at three reports', async () => {
    const db = await freshDb()
    const id = seedId(1, 'fr')
    const status = async () =>
      (await db.query<{ s: string | null }>(`select public.report_gallery_item('${id}') as s`)).rows[0]?.s
    expect(await status()).toBe('visible')
    expect(await status()).toBe('visible')
    expect(await status()).toBe('hidden')
    expect(await status()).toBeNull()
    const seen = await as(db, 'anon', async () => (await db.query(`select 1 from public.gallery_items where id = '${id}'`)).rows)
    expect(seen).toHaveLength(0)
    expect(await status()).toBeNull()
  })

  it('report_gallery_item ignores an unknown id', async () => {
    const db = await freshDb()
    const r = await db.query<{ s: string | null }>(`select public.report_gallery_item('11111111-1111-4111-8111-111111111111') as s`)
    expect(r.rows[0]?.s).toBeNull()
  })

  it('publish_gallery_item inserts a visible row that expires in 30 days, and anon can read it', async () => {
    const db = await freshDb()
    const r = await db.query<{ id: string }>(
      `select public.publish_gallery_item('en','Name','Plaque','Limit', array[1,2,0]::smallint[], 'dart', 'agents', 50) as id`,
    )
    const id = r.rows[0]!.id
    const row = (await db.query<{ days: number; status: string; origin: string; report_count: number }>(
      `select round(extract(epoch from (expires_at - created_at)) / 86400)::int as days, status, origin, report_count
       from public.gallery_items where id = '${id}'`,
    )).rows[0]
    expect(row).toEqual({ days: 30, status: 'visible', origin: 'agents', report_count: 0 })
    const seen = await as(db, 'anon', async () => (await db.query(`select 1 from public.gallery_items where id = '${id}'`)).rows)
    expect(seen).toHaveLength(1)
  })

  it('publish_gallery_item refuses at the visible cap, and does not count hidden items', async () => {
    const db = await freshDb()
    const publish = (cap: number) =>
      db.query(`select public.publish_gallery_item('fr','N','P','L', array[0,0,0]::smallint[], 'paris', 'assembly', ${cap})`)
    // 12 seed rows are visible: a cap of 13 allows exactly one more.
    await publish(13)
    expect(await errorCode(publish(13))).toBe('P0001')
    await db.exec(`update public.gallery_items set status = 'hidden' where origin = 'assembly'`)
    await publish(13)
  })

  it('publish_gallery_item refuses the seed origin and bad values', async () => {
    const db = await freshDb()
    const call = (origin: string, lang = 'fr', parts = 'array[0,0,0]', name = 'N') =>
      db.query(`select public.publish_gallery_item('${lang}','${name}','P','L', ${parts}::smallint[], 'paris', '${origin}', 50)`)
    expect(await errorCode(call('seed'))).toBe('P0001')
    expect(await errorCode(call('assembly', 'de'))).toBe('23514')
    expect(await errorCode(call('assembly', 'fr', 'array[0,0,3]'))).toBe('23514')
    expect(await errorCode(call('assembly', 'fr', 'array[0,0]'))).toBe('23514')
    expect(await errorCode(call('assembly', 'fr', 'array[0,0,0]', 'x'.repeat(61)))).toBe('23514')
  })

  it('publish_gallery_item deletes expired rows, never the seed rows', async () => {
    const db = await freshDb()
    await db.exec(`insert into public.gallery_items (created_at,expires_at,lang,name,plaque,limit_text,parts,inspiration_id,origin)
      values (now() - interval '40 days', now() - interval '10 days','fr','vieux','p','l',array[0,0,0]::smallint[],'paris','assembly')`)
    await db.query(`select public.publish_gallery_item('fr','N','P','L', array[0,0,0]::smallint[], 'paris', 'assembly', 50)`)
    expect(await countOf(db, 'gallery_items')).toBe(13)
    const old = await db.query(`select 1 from public.gallery_items where name = 'vieux'`)
    expect(old.rows).toHaveLength(0)
  })
})

describe('the seed', () => {
  it('matches the content data, both languages', async () => {
    const db = await freshDb()
    for (const s of SEED_INVENTIONS) {
      for (const lang of ['fr', 'en'] as const) {
        const r = await db.query<{ name: string; plaque: string; limit_text: string; parts: number[]; inspiration_id: string; origin: string; status: string; infinite: boolean }>(
          `select name, plaque, limit_text, parts, inspiration_id, origin, status, expires_at = 'infinity' as infinite
           from public.gallery_items where id = '${seedId(s.n, lang)}'`,
        )
        expect(r.rows[0], `${s.n} ${lang}`).toEqual({
          name: s[lang].name,
          plaque: s[lang].plaque,
          limit_text: s[lang].limit,
          parts: [...s.parts],
          inspiration_id: s.inspirationId,
          origin: 'seed',
          status: 'visible',
          infinite: true,
        })
      }
    }
  })

  it('has six inventions with a real exhibit as inspiration, and no digit, name or link', () => {
    expect(SEED_INVENTIONS).toHaveLength(6)
    for (const s of SEED_INVENTIONS) {
      expect(EXHIBIT_IDS).toContain(s.inspirationId)
      for (const lang of ['fr', 'en'] as const) {
        const text = `${s[lang].name} ${s[lang].plaque} ${s[lang].limit}`
        expect(text).not.toMatch(/\d|https?:|www\.|@/)
        expect(s[lang].name.length).toBeLessThanOrEqual(60)
        expect(s[lang].plaque.length).toBeLessThanOrEqual(280)
        expect(s[lang].limit.length).toBeLessThanOrEqual(160)
      }
    }
  })

  it('has default flags all on, and every exhibit starts at zero', async () => {
    const db = await freshDb()
    const flags = (await db.query<{ key: string; enabled: boolean }>('select key, enabled from public.feature_flags order by key')).rows
    expect(flags).toEqual([
      { key: 'ai_enabled', enabled: true },
      { key: 'gallery_write_enabled', enabled: true },
      { key: 'stats_write_enabled', enabled: true },
    ])
    const stats = (await db.query<{ exhibit_id: string; kept_count: string }>('select exhibit_id, kept_count from public.exhibit_stats')).rows
    expect(stats.map((s) => s.exhibit_id).sort()).toEqual([...EXHIBIT_IDS].sort())
    expect(stats.every((s) => Number(s.kept_count) === 0)).toBe(true)
  })
})
