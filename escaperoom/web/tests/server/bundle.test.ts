// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { buildBundle, sqlFilesInOrder } from '../../scripts/bundle-sql.mjs'
import { buildSeedSql } from '../../scripts/gen-seed.mjs'
import { freshDb, migrationFiles, readSql } from './pg'
import { PGlite } from '@electric-sql/pglite'

describe('supabase/bundle.sql', () => {
  it('equals the migrations in order, then the seed', () => {
    const bundle = readSql('bundle.sql')
    const files = [...migrationFiles().map((f) => `migrations/${f}`), 'seed.sql']
    expect(sqlFilesInOrder()).toEqual(files)
    let at = 0
    for (const f of files) {
      const marker = `-- ===== ${f} =====\n`
      const i = bundle.indexOf(marker, at)
      expect(i, f).toBeGreaterThanOrEqual(at)
      const body = readSql(f).trimEnd()
      expect(bundle.slice(i + marker.length, i + marker.length + body.length), f).toBe(body)
      at = i + marker.length + body.length
    }
    expect(bundle).toBe(buildBundle())
  })

  it('applies on an empty database in one go and gives the same tables as the files', async () => {
    const db = new PGlite()
    await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;`)
    await db.exec(readSql('bundle.sql'))
    const ref = await freshDb()
    const q = `select table_name, column_name, data_type from information_schema.columns where table_schema = 'public' order by 1, 2`
    expect((await db.query(q)).rows).toEqual((await ref.query(q)).rows)
  })

  it('supabase/seed.sql is what the generator writes from the content data', () => {
    expect(readSql('seed.sql')).toBe(buildSeedSql())
  })
})
