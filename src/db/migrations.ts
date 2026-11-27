import { Kysely, Migration, MigrationProvider } from 'kysely'

const migrations: Record<string, Migration> = {}

export const migrationProvider: MigrationProvider = {
  async getMigrations() {
    return migrations
  },
}

migrations['001'] = {
  async up(db: Kysely<unknown>) {
    await db.schema
      .createTable('post')
      .addColumn('uri', 'varchar', (col) => col.primaryKey())
      .addColumn('cid', 'varchar', (col) => col.notNull())
      .addColumn('replyParent', 'varchar')
      .addColumn('replyRoot', 'varchar')
      .addColumn('indexedAt', 'varchar', (col) => col.notNull())
      .execute()
    await db.schema
      .createTable('sub_state')
      .addColumn('service', 'varchar', (col) => col.primaryKey())
      .addColumn('cursor', 'integer', (col) => col.notNull())
      .execute()
  },
  async down(db: Kysely<unknown>) {
    await db.schema.dropTable('post').execute()
    await db.schema.dropTable('sub_state').execute()
  },
}

const archiveColumns = [
  'author',
  'text',
  'createdAt',
  'langs',
  'record',
  'matchedTerm',
] as const

migrations['002'] = {
  async up(db: Kysely<unknown>) {
    // SQLite only allows one column per ALTER TABLE
    for (const col of archiveColumns) {
      await db.schema.alterTable('post').addColumn(col, 'text').execute()
    }
    await db.schema
      .createIndex('post_indexed_at_cid_idx')
      .on('post')
      .columns(['indexedAt', 'cid'])
      .execute()
  },
  async down(db: Kysely<unknown>) {
    await db.schema.dropIndex('post_indexed_at_cid_idx').execute()
    for (const col of archiveColumns) {
      await db.schema.alterTable('post').dropColumn(col).execute()
    }
  },
}
