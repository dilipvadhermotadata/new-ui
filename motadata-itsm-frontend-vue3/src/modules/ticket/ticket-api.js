import api from '@/api'
import { isLoggedIn, isPortalLogin } from '@/utils/auth'
import { encodePublicId } from '@/utils/public-id-codec'
import {
  getRootTranslator,
  getRootPluaralTranslator,
  getModuleTranslator,
} from '@/utils/get-module-translator'
import {
  transformTicketForList,
  transformTicketForDetail,
  transformTicketForServer,
  transformTicketConversionForServer,
  transformSolutionForServer,
  transformDiagnosisForServer,
} from '@/data/ticket'
import { transformWatcher, transformWatcherForServer } from '@/data/watcher'
import { buildFlatQualificationStructure, buildNameFilterQuery } from '@/data/qualification'
import { transformAvailableColumn, transformExportGridDataForServer } from '@/data/report'
import { successToast, errorToast } from '@ui'
import Constants from '@constants'
import { portalPrefix, portalSegment, portalPublicOrAdminPrefix } from '@utils/portal-path'
import { portalOrPublicPrefix } from '@utils/portal-path'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()
const __moduleTc = getModuleTranslator('ticket-module')

export function searchTicketsApi(moduleName, qualifications, limit, offset, sortedColumn) {
  return api
    .post(
      `/${moduleName}/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformTicketForDetail),
        total: data.totalCount,
      }
    })
}

export function getApi(moduleName, id, isPublic) {
  return api
    .get(`${isPublic || isPortalLogin() ? '/cportal' : ''}/${moduleName}/${id}`)
    .then(transformTicketForDetail)
}

export function getMergedRequestApi(moduleName, id) {
  return api.get(`/cportal/${moduleName}/mergedrequestdetail/${id}`).then(transformTicketForDetail)
}

export function updateApi(moduleName, { id, ...change }, isPublic) {
  return api
    .patch(
      `${isPublic || isPortalLogin() ? '/cportal' : ''}/${moduleName}/${id}`,
      transformTicketForServer(change),
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc(moduleName, 1),
        }),
      }
    )
    .then(transformTicketForDetail)
}

export function createApi(moduleName, request, isPublic, additionalParams = {}) {
  return api.post(
    `${isPublic ? portalOrPublicPrefix() : ''}/${moduleName}`,
    {
      ...transformTicketForServer(request),
      captchaInfo: { ...additionalParams },
    },
    !isLoggedIn() && moduleName === Constants.REQUEST
      ? {}
      : {
          message: __rootT('created_successfully', {
            resource: __rootTc(moduleName, 1),
          }),
        }
  )
}

export function getActiveTicketsApi(
  moduleName,
  model,
  sourceId,
  destinationModel,
  qualifications,
  limit,
  offset
) {
  return api
    .post(
      `/${moduleName}/${model}/${sourceId}/${destinationModel}/activeTickets`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformTicketForDetail),
        total: data.totalCount,
      }
    })
}

export function createSplitRequestApi(moduleName, request, parentId) {
  return api.post(`/${moduleName}/split/${parentId}`, transformTicketForServer(request), {
    message: __rootT('created_successfully', {
      resource: __rootTc(moduleName, 1),
    }),
  })
}

export function sendFeedbackApi(id) {
  return api.get(`/request/${id}/sendfeedback`, {
    message: __rootT('sent_successfully', { resource: __rootTc('feedback') }),
  })
}

export function bulkUpdateApi(moduleName, ids, data) {
  const payload = {
    objectIds: ids,
    updateMap: transformTicketForServer(data),
  }
  return api
    .patch(`/${moduleName}/bulk/update`, payload, {
      notify: false,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${data.successIds.length} ${__rootT(
            data.successIds.length > 1 ? 'updated_successfully_multiple' : 'updated_successfully',
            {
              resource: __rootTc(moduleName, data.successIds.length),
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

export function bulkUpdateRequestSolutionApi(ids, data) {
  const payload = {
    objectIds: ids,
    updateMap: transformSolutionForServer(data),
  }
  return api
    .patch('/request/work/bulk/update', payload, {
      notify: false,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(`${__rootT('request_solution_updated_successfully')}`)
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}
export function bulkUpdateProblemSolutionApi(ids, data) {
  const payload = {
    objectIds: ids,
    updateMap: transformSolutionForServer(data),
  }
  return api
    .patch('/problem/work/bulk/update', payload, {
      notify: false,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(`${__rootT('problem_solution_updated_successfully')}`)
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage,
        })),
      }
    })
}

export function bulkUpdateDiagnosisApi(moduleName, ids, data) {
  const payload = {
    objectIds: ids,
    updateMap: transformDiagnosisForServer(data),
  }
  return api
    .patch(`/${moduleName}/work/bulk/update`, payload, {
      notify: false,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${__rootT(`module_diagnosis_updated_successfully`, { module: __rootTc(moduleName, data.successIds.length) })}`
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

export function archiveApi(moduleName, id) {
  return api.delete(`/${moduleName}/delete/${id}`, {
    message: __rootT('archived_successfully', {
      resource: __rootTc(moduleName),
    }),
  })
}

export function bulkDeleteApi(moduleName, ids) {
  return api
    .delete(`/${moduleName}/bulk/delete`, {
      data: { objectIds: ids },
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${data.successIds.length} ${__rootT(
            data.successIds.length > 1 ? 'archived_successfully_multiple' : 'archived_successfully',
            {
              resource: __rootTc(moduleName, data.successIds.length),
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

export function mergeRequestApi(
  primaryRequestId,
  secondaryRequestIds,
  primaryNote,
  secondaryNote,
  noteData
) {
  const payload = {
    primaryTicketId: primaryRequestId,
    mergeTicketIds: secondaryRequestIds,
    primaryComment: primaryNote,
    secondaryComment: secondaryNote,
  }

  // Send notes and noteAttachments if noteData exists
  if (noteData) {
    if (noteData.notes) {
      payload.notes = noteData.notes
    }
    if (noteData.noteAttachments && noteData.noteAttachments.length > 0) {
      payload.noteAttachments = noteData.noteAttachments
    }
  }

  return api
    .post(`request/merge`, payload, {
      notify: false,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(__moduleTc('merged_successfully'))
      } else if (!Object.keys(data.failerIds || {}).length) {
        successToast(__moduleTc('merged_successfully'))
      }
      return {
        failed: Object.keys(data.failerIds || {}).map((key) => ({
          id: parseInt(key, 10),
          message: data.failerIds[key].userMessage || data.userMessage,
        })),
      }
    })
}

export function getRequestsForUserApi(userId, limit, offset) {
  return api
    .get(`/request/history/${encodePublicId(userId)}`, {
      params: {
        offset: offset || 0,
        size: limit === undefined ? 1000 : limit,
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformTicketForList),
        total: data.totalCount,
      }
    })
}

export function bulkUnMarkAsSpamApi(ids) {
  return api.post(
    `/request/bulk/unspam`,
    { objectIds: ids },
    {
      message: __rootT('updated_successfully', {
        resource: __rootTc('request', ids.length),
      }),
    }
  )
}

export function bulkUnarchiveApi(moduleName, ids) {
  return api.patch(`/${moduleName}/bulk/unarchive`, { objectIds: ids }).then((data) => {
    if (data.successIds && data.successIds.length) {
      successToast(
        `${data.successIds.length} ${__rootT(
          data.successIds.length > 1 ? 'updated_successfully_multiple' : 'updated_successfully',
          {
            resource: __rootTc(moduleName, data.successIds.length),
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

export function bulkPermanentDeleteApi(moduleName, ids) {
  return api
    .delete(`/${moduleName}/bulk/permanentdelete`, {
      data: { objectIds: ids },
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${data.successIds.length} ${__rootT(
            data.successIds.length > 1 ? 'deleted_successfully_multiple' : 'deleted_successfully',
            {
              resource: __rootTc(moduleName, data.successIds.length),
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

export function getTaskResourceDetailApi(moduleName, id, isPublic) {
  return api.get(`${portalSegment()}${moduleName}/ref/task/${id}`).then(transformTicketForDetail)
}

export function getExportAvailableColumnsApi(moduleName, additionalParams = {}) {
  return api
    .get(`/analytics${portalPrefix()}/export/${moduleName}/supporteddata`, {
      params: {
        ...additionalParams,
      },
    })
    .then((data) => {
      const transformedData = {}
      transformedData.exportColumns = data.exportColumns.map(transformAvailableColumn)
      return transformedData
    })
}

export function exportDataApi(data, message, sortBy) {
  const params = sortBy ? { sort_by: sortBy } : {}
  return api.post(
    `/analytics${portalPrefix()}/export/griddata`,
    transformExportGridDataForServer(data),
    {
      params,
      message:
        message ||
        __rootT('export_successfully', {
          resource: __rootTc(
            `${
              data.model === Constants.CMDB
                ? 'ci'
                : data.model === Constants.CVE_VIEW
                  ? 'detected_cves'
                  : data.model === Constants.VULN_PATCH_CVE_VIEW
                    ? 'vulnerability'
                    : data.model
            }`
          ),
        }),
    },
    {
      notification: {
        error: {
          message: __rootT('error'),
        },
      },
    }
  )
}

export function getRequestDataFromAPIFieldApi(data, fieldId) {
  return api
    .post(`${portalPublicOrAdminPrefix(true)}/apifield/request/${fieldId}`, data, { notify: false })
    .then((response) => {
      return {
        ...transformTicketForDetail({
          ...(response || {}),
          requesterName: response.requester,
        }),
        apiResponseMessage: response.apiResponseMessage,
        apiSuccess: response.apiSuccess,
      }
    })
}

export function getChangeScheduleConflictApi(moduleName, data, limit, offset) {
  return api
    .post(`/${moduleName}/scheduleconflict`, data, {
      params: {
        offset: offset || 0,
        size: limit === undefined ? 1000 : limit,
      },
      notification: {
        error: {
          message: __rootT('error'),
        },
      },
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformTicketForDetail),
        total: data.totalCount,
      }
    })
}

export function getTicketsByStatusIdApi(
  statusId,
  moduleName,
  qualifications,
  limit,
  offset,
  sortedColumn
) {
  return api
    .post(
      `/${moduleName}/search/byqual/${statusId}`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformTicketForDetail),
        total: data.totalCount,
      }
    })
}

export function getWatcherApi(moduleName, id) {
  return api.get(`${portalSegment()}${moduleName}/${id}/watchers`).then(transformWatcher)
}

export function updateWatcherApi(moduleName, { id, ...change }, isPublic) {
  return api
    .patch(`${moduleName}/${id}/watchers`, transformWatcherForServer(change), {
      message: __rootT('updated_successfully', {
        resource: __rootTc(moduleName, 1),
      }),
    })
    .then(transformWatcher)
}

export function conversionApi(moduleName, id, data, source, target) {
  return api
    .post(
      `${moduleName}/${id}/conversion`,
      {
        ...transformTicketConversionForServer(data),
      },
      {
        message: __rootT('conversion_done_successfully', {
          source: __rootTc(source),
          target: __rootTc(target),
        }),
      }
    )
    .then(transformTicketForDetail)
}
