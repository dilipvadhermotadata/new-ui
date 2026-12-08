import { transformQualificationForServer, transformQualification } from '@data/qualification'

export function transformAssetChangeLogArchive(changeLog) {
  return {
    id: changeLog.id,
    qualifications: transformQualification(
      changeLog.excludeAssetQualification || { groups: [], operators: [] }
    ),
    archiveAssetChangeLogTime: changeLog.archiveAssetChangeLogTime,
    archiveAssetChangeLog: changeLog.archiveAssetChangeLog,
    archiveAssetChangeLogTimeUnit: changeLog.archiveAssetChangeLogTimeUnit || 'days',
  }
}

export function transformAssetChangeLogArchiveForServer(changeLog) {
  return {
    name: changeLog.name,
    type: changeLog.type,
    excludeAssetQualification: transformQualificationForServer(changeLog.qualifications),
    archiveAssetChangeLogTime: changeLog.archiveAssetChangeLogTime,
    archiveAssetChangeLog: changeLog.archiveAssetChangeLog,
    archiveAssetChangeLogTimeUnit: changeLog.archiveAssetChangeLogTimeUnit,
  }
}
