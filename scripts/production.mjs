import pg from 'pg'
import { readFile } from 'node:fs/promises'
import { productionConnection } from '../packages/database/production.mjs'

export async function migrate(client) {
  await client.query('begin')
  try {
    await client.query("set local lock_timeout='8s'")
    await client.query("select pg_advisory_xact_lock(hashtext('toolguard_v1'))")
    const exists = await client.query("select to_regnamespace('toolguard') as existing")
    if (exists.rows[0].existing) {
      const check = await client.query('select version from toolguard.schema_version')
      if (check.rows[0]?.version !== 1) throw Error('Unrecognized schema')
    } else {
      await client.query('create schema toolguard')
      await client.query('revoke all on schema toolguard from public')
      await client.query('set local search_path=toolguard')
      for (const file of ['migrations/001_identity.sql', 'production.sql'])
        await client.query(await readFile(new URL('../packages/database/' + file, import.meta.url), 'utf8'))
    }
    await client.query('commit')
  } catch (e) {
    await client.query('rollback')
    throw e
  }
}

export async function prepareProduction() {
  if (process.env.VERCEL_ENV !== 'production') return
  if (!process.env.DATABASE_URL) {
    console.log('ToolGuard demo only. DATABASE_URL missing in Production.')
    return
  }
  let client
  try {
    client = new pg.Client(productionConnection(process.env.DATABASE_URL))
    await client.connect()
    await migrate(client)
    console.log('ToolGuard production schema ready.')
  } catch (e) {
    const code = /^[A-Z0-9_]{4,32}$/.test(e.code) ? e.code : 'CONFIGURATION'
    console.error(
      'ToolGuard production database check failed (' +
        code +
        '). Check the PostgreSQL URL, TLS and schema permissions.',
    )
    throw Error('Production database unavailable')
  } finally {
    await client?.end()
  }
}
