import type { IDatabaseService } from './databaseTypes'
import { SCHEMA_VERSION, SCHEMA_STATEMENTS_V1, INSERT_SCHEMA_VERSION, QUERY_SCHEMA_VERSION } from './databaseSchema'

export async function getCurrentVersion(db: IDatabaseService): Promise<number> {
  try {
    const result = await db.query(QUERY_SCHEMA_VERSION)
    if (result.rows.length > 0) {
      return parseInt(result.rows[0].value as string, 10) || 0
    }
  } catch {
    // Table doesn't exist yet — version 0
  }
  return 0
}

export async function runMigrations(db: IDatabaseService): Promise<void> {
  const currentVersion = await getCurrentVersion(db)

  if (currentVersion < 1) {
    for (const stmt of SCHEMA_STATEMENTS_V1) {
      await db.execute(stmt)
    }
    await db.execute(INSERT_SCHEMA_VERSION, [SCHEMA_VERSION])
  }

  // Future migrations: else if (currentVersion < 2) { ... }
}
