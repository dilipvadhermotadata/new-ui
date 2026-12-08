import Constants from '@/constants'
import { getEncryptedPassword } from '@/utils/password'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'
import { exportDataApi, exportPlanningDataApi } from '../../project-api'

export const PLANNING_EXPORT_COLUMNS = [
  'name',
  'subject',
  'groupId',
  'taskTypeId',
  'technicianId',
  'duration',
  'statusId',
  'priorityId',
  'notifyBeforeHours',
  'description',
  'completion',
  'startTime',
]

const getAvailableAttachmentPassword = (data, attachmentPassword) => {
  if (!data.enabled) return ''
  return getEncryptedPassword(data.protectedPassword || attachmentPassword)
}

/** Submits an ExportDrawer request for every task in the project's plan. */
export function exportPlanningTasks(data, { projectId, isPortal, attachmentPassword }) {
  const qualification = buildFlatQualificationStructure([
    buildRelationalQualificationStructure('refId', 'in', [projectId], 'long', 'db'),
    !isPortal
      ? buildRelationalQualificationStructure('refModel', 'in', [Constants.PROJECT], 'enum', 'db')
      : buildRelationalQualificationStructure(
          'task.refModel',
          'in',
          [Constants.PROJECT],
          'enum',
          'property'
        ),
  ])
  const requestData = {
    model: Constants.TASK,
    exportFormat: data.exportFormat,
    enabled: data.enabled,
    attachmentPassword: getAvailableAttachmentPassword(data, attachmentPassword),
    columns: data.columns.map((c, i) => ({ propKey: c, orderNumber: i + 1 })),
    qualification,
  }
  const apiFn = isPortal ? exportPlanningDataApi : exportDataApi
  return apiFn(requestData)
}
