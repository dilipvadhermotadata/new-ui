import { describe, it, expect } from 'vitest'
import UniqBy from 'lodash/uniqBy'

import { transformDatabaseBackup } from '@data/database-backup'

describe('database-backup.js', () => {
  it('maps all fields and uses the file name as a stable id', () => {
    const result = transformDatabaseBackup({
      disabled: false,
      dbBackupFileName: 'backup.sql',
      dbBackupFolderPath: '/backups',
      dbBackupDate: 1000,
      dbBackupSize: 5000,
    })
    expect(result).toEqual({
      id: 'backup.sql',
      disabled: false,
      dbBackupFileName: 'backup.sql',
      dbBackupFolderPath: '/backups',
      dbBackupDate: 1000,
      dbBackupSize: 5000,
    })
  })

  // Bug 43073 Issue 2: repeated Reload fired concurrent fetches whose responses
  // were merged with UniqBy(..., 'id'). A random id per fetch defeated the dedupe
  // and duplicated rows. The same backup file must transform to the SAME id so the
  // merge collapses duplicates.
  it('produces a stable id across repeated transforms of the same file', () => {
    const raw = { dbBackupFileName: 'daily_2026_07_16.zip', dbBackupDate: 1, dbBackupSize: 9 }
    expect(transformDatabaseBackup(raw).id).toBe(transformDatabaseBackup(raw).id)
  })

  it('dedupes duplicate backup entries when two fetch responses are merged by id', () => {
    const serverRows = [{ dbBackupFileName: 'backup_A.zip' }, { dbBackupFileName: 'backup_B.zip' }]
    const firstFetch = serverRows.map(transformDatabaseBackup)
    const secondFetch = serverRows.map(transformDatabaseBackup)
    const merged = UniqBy([...firstFetch, ...secondFetch], 'id')
    expect(merged).toHaveLength(2)
  })
})
