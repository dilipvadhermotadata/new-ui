import api from '@api'
import { transformTask, transformTaskForServer } from '@data/task'
import { successToast } from '@ui'

import { getRootPluaralTranslator, getRootTranslator } from '@utils/get-module-translator'
import { portalPrefix, portalSegment } from '@utils/portal-path'
const __rootTc = getRootPluaralTranslator()
const __rootT = getRootTranslator()
export function searchMyTasksApi(
  qualifications,
  limit,
  offset,
  sortedColumn,
  additionalUrlParams = {}
) {
  return api
    .post(
      `${portalPrefix()}/mytasks`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
          ...additionalUrlParams,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformTask),
        total: data.totalCount,
      }
    })
}
export function getMyTaskApi(id) {
  return api.get(`${portalPrefix()}/task/${id}`).then(transformTask)
}

export function getMyTaskupdateApi({ id, ...change }) {
  return api
    .patch(`${portalPrefix()}/task/${id}`, transformTaskForServer(change), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('task'),
      }),
    })
    .then(transformTask)
}

export function getMyTasksByStatusIdsApi(statusId, qualifications, limit, offset, sortedColumn) {
  return api
    .post(
      `${portalSegment()}mytasks/${statusId}`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformTask),
        total: data.totalCount,
      }
    })
}

/**
 * Bulk assign tasks to a technician
 * @param {Array<number>} taskIds - Array of task IDs to assign
 * @param {number} technicianId - ID of the technician to assign tasks to
 * @returns {Promise}
 */
export function bulkAssignTasksApi(taskIds, technicianId) {
  return api.patch(
    '/task/bulk/assign',
    {
      objectIds: taskIds,
      technicianId: technicianId,
    },
    {
      message: __rootT('updated_successfully', {
        resource: __rootTc('task', taskIds.length),
      }),
    }
  )
}

/**
 * Bulk update tasks with common fields
 * @param {Array<number>} taskIds - Array of task IDs to update
 * @param {Object} updates - Object containing fields to update
 * @returns {Promise}
 */
export function bulkUpdateTasksApi(taskIds, updates) {
  const payload = {
    objectIds: taskIds,
    updateMap: transformTaskForServer(updates),
  }
  return api
    .patch('/task/bulk/update', payload, {
      notify: false,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length > 0) {
        successToast(
          `${data.successIds.length} ${__rootT(
            data.successIds.length > 1 ? 'updated_successfully_multiple' : 'updated_successfully',
            {
              resource: __rootTc('task', data.successIds.length),
            }
          )}`
        )
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

/**
 * Bulk archive tasks
 * @param {Array<number>} taskIds - Array of task IDs to archive
 * @returns {Promise}
 */
export function bulkArchiveTasksApi(taskIds) {
  return api
    .delete('/task/bulk/delete', {
      data: { objectIds: taskIds },
    })
    .then((data) => {
      if (data.successIds && data.successIds.length > 0) {
        successToast(
          `${data.successIds.length} ${__rootT(
            data.successIds.length > 1 ? 'archived_successfully_multiple' : 'archived_successfully',
            {
              resource: __rootTc('task', data.successIds.length),
            }
          )}`
        )
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

/**
 * Bulk restore archived tasks
 * @param {Array<number>} taskIds - Array of task IDs to restore
 * @returns {Promise}
 */
export function bulkRestoreTasksApi(taskIds) {
  return api.patch('/task/bulk/unarchive', { objectIds: taskIds }).then((data) => {
    if (data.successIds && data.successIds.length > 0) {
      successToast(
        `${data.successIds.length} ${__rootT(
          data.successIds.length > 1 ? 'updated_successfully_multiple' : 'updated_successfully',
          {
            resource: __rootTc('task', data.successIds.length),
          }
        )}`
      )
    }
    return {
      failed: Object.keys(data.failerIds || {}).map((key) => ({
        id: parseInt(key, 10),
        message: data.failerIds[key].userMessage,
      })),
    }
  })
}

/**
 * Bulk permanently delete tasks
 * @param {Array<number>} taskIds - Array of task IDs to permanently delete
 * @returns {Promise}
 */
export function bulkPermanentDeleteTasksApi(taskIds) {
  return api
    .delete('/task/bulk/permanentdelete', {
      data: { objectIds: taskIds },
    })
    .then((data) => {
      if (data.successIds && data.successIds.length > 0) {
        successToast(
          `${data.successIds.length} ${__rootT(
            data.successIds.length > 1 ? 'deleted_successfully_multiple' : 'deleted_successfully',
            {
              resource: __rootTc('task', data.successIds.length),
            }
          )}`
        )
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}
