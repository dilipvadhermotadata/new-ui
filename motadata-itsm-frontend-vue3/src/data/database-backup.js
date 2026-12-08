export function transformDatabaseBackup(databasebackup) {
  return {
    // Stable id keyed on the unique file name so repeated Reload fetches dedupe
    // in the list merge instead of piling up duplicates (Bug 43073).
    id: databasebackup.dbBackupFileName,
    disabled: databasebackup.disabled,
    dbBackupFileName: databasebackup.dbBackupFileName,
    dbBackupFolderPath: databasebackup.dbBackupFolderPath,
    dbBackupDate: databasebackup.dbBackupDate,
    dbBackupSize: databasebackup.dbBackupSize,
    // canDelete: data.deleteableOob,
    // canEdit: data.updatebleOob,
  }
}
