import api from '@/api'
import {
  transformProjectForList,
  transformProjectForServer,
  transformProject,
  transformMember,
} from '@/data/project'
import {
  getRootTranslator,
  getRootPluaralTranslator,
  // getModuleTranslator,
} from '@/utils/get-module-translator'
import { successToast } from '@ui'
import { transformExportGridDataForServer } from '@/data/report'
import { portalDir, portalPrefix } from '@utils/portal-path'

// import config from './config'

const __rootTc = getRootPluaralTranslator()
const __rootT = getRootTranslator()
// const __moduleTc = getModuleTranslator(config.translationKey)
export function searchProjectsApi(qualifications, limit, offset, sortedColumn) {
  return api
    .post(
      `${portalPrefix()}/project/search/byqual`,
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
        items: data.objectList ? (data.objectList || []).map(transformProjectForList) : [],
        total: data.totalCount,
      }
    })
}

export function bulkUpdateMemberApi(id, data) {
  return api
    .patch(`${portalPrefix()}/project/${id}/member/role`, data, {
      notify: true,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${__rootT(
            data.successIds.length > 1 ? 'updated_successfully_multiple' : 'updated_successfully',
            {
              resource: __rootTc('project_member', data.successIds.length),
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

export function createApi(project) {
  return api.post(`${portalPrefix()}/project`, transformProjectForServer(project), {
    message: __rootT('created_successfully', {
      resource: __rootTc('project', 1),
    }),
  })
}

export function cloneProjectApi(project, id) {
  return api.post(`${portalPrefix()}/project/clone/${id}`, transformProjectForServer(project), {
    message: __rootT('created_successfully', {
      resource: __rootTc('project', 1),
    }),
  })
}

export function getApi(id, isPublic) {
  return api.get(`${portalPrefix()}/project/${id}`).then(transformProject)
}

export function exportDataApi(data, message, sortBy) {
  const params = sortBy ? { sort_by: sortBy } : {}
  return api.post(
    `/analytics${portalPrefix()}/export/griddata`,
    transformExportGridDataForServer(data),
    {
      params,
      message: __rootT('export_successfully', {
        resource: __rootTc(data.model),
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

export function exportPlanningDataApi(data) {
  return api.post(
    `/analytics/cportal/export/project/planning`,
    transformExportGridDataForServer(data),
    {
      message: __rootT('export_successfully', {
        resource: __rootTc(data.model),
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

export function deleteApi(id, additionalUrlParams = {}) {
  return api.delete(`${portalPrefix()}/project/${id}`, {
    params: {
      ...additionalUrlParams,
    },
    message: __rootT('archived_successfully', {
      resource: __rootTc('project', id.length),
    }),
  })
}

export function getMembersApi(id, pageSize, offset) {
  return api
    .get(`${portalPrefix()}/project/memberdata/${id}`, {
      params: {
        offset: offset || 0,
        size: pageSize || 1000,
      },
      notify: false,
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformMember),
        total: data.totalCount,
      }
    })
}

export function bulkUnarchiveApi(ids) {
  return api.patch(`${portalPrefix()}/project/bulk/unarchive`, { objectIds: ids }).then((data) => {
    if (data.successIds && data.successIds.length) {
      successToast(
        `${__rootT(
          data.successIds.length > 1 ? 'updated_successfully_multiple' : 'updated_successfully',
          {
            resource: __rootTc('project', data.successIds.length),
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

export function bulkPermanentDeleteApi(ids) {
  return api
    .delete(`${portalPrefix()}/project/bulk/permanentdelete`, {
      data: { objectIds: ids },
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${__rootT(
            data.successIds.length > 1 ? 'deleted_successfully_multiple' : 'deleted_successfully',
            {
              resource: __rootTc('project', data.successIds.length),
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

export function bulkDeleteApi(ids, additionalUrlParams = {}) {
  return api
    .delete(`${portalPrefix()}/project/bulk/delete`, {
      data: { objectIds: ids },
      params: {
        ...additionalUrlParams,
      },
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          __rootT('archived_successfully', {
            resource: __rootTc('project', ids.length),
          })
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

export function updateApi({ id, ...change }) {
  return api
    .patch(`${portalPrefix()}/project/${id}`, transformProjectForServer(change), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('project', 1),
      }),
    })
    .then(transformProject)
}

export function bulkUpdateApi(id, project, type, action) {
  const payload = {
    objectIds: id,
    updateMap: transformProjectForServer(project),
  }
  return api
    .patch(`${portalPrefix()}/project/bulk/update`, payload, {
      notify: true,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${__rootT(
            data.successIds.length > 1
              ? action === 'add'
                ? 'added_successfully_multiple'
                : 'updated_successfully_multiple'
              : action === 'add'
                ? 'added_successfully'
                : 'updated_successfully',
            {
              resource: __rootTc(type || 'project', data.successIds.length),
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

export function getRedirectionUrl(moduleName, id) {
  return api.get(`${portalDir()}${moduleName}/${id}/accessurl`).then((data) => {
    return data.url
  })
}
