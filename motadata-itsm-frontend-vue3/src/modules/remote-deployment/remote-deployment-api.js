import api from '@api'
import { transformSupportData } from '@data/workflow'
import {
  transformRemoteDeploymentForList,
  transformRemoteDeploymentForDetail,
  transformRemoteDeploymentForServer,
} from '@data/remote-deployment'
import Constants from '@constants'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import { successToast, errorToast } from '@ui'
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const configType = {
  [Constants.PATCH_REMOTE_DEPLOYMENT]: 'patch',
  [Constants.PACKAGES_REMOTE_DEPLOYMENT]: 'packages',
  [Constants.REGISTRY_REMOTE_DEPLOYMENT]: 'registry',
  [Constants.ASSET_CONFIGURATION]: 'asset_configuration',
  [Constants.AGENT_ACTIONS]: 'remote_agent_actions',
}
export function searchRemoteDeploymentApi(moduleName, qualifications, limit, offset, sortedColumn) {
  return api
    .post(
      `remotedeployment/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
          configType: configType[moduleName],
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
        items: data.objectList ? (data.objectList || []).map(transformRemoteDeploymentForList) : [],
        total: data.totalCount,
      }
    })
}

export function getApi(id, moduleName) {
  return api
    .get(`/remotedeployment/${id}`, {
      params: {
        configType: configType[moduleName],
      },
    })
    .then(transformRemoteDeploymentForDetail)
}

export function updateApi({ id, ...change }, moduleName) {
  return api
    .patch(`/remotedeployment/${id}`, transformRemoteDeploymentForServer(change), {
      params: {
        configType: configType[moduleName],
      },
      message: __rootT('updated_successfully', {
        resource: __rootTc(moduleName, 1),
      }),
    })
    .then(transformRemoteDeploymentForDetail)
}

export function createApi(data, moduleName) {
  return api.post('/remotedeployment', transformRemoteDeploymentForServer(data), {
    message: __rootT('created_successfully', {
      resource: __rootTc(moduleName, 1),
    }),
  }).then(transformRemoteDeploymentForDetail)
}

export function getSupportDataApi() {
  return api.get(`remotedeployment/targetComputer/supportedData`).then((data) => {
    return transformSupportData({
      qualifications: data.objectList || [],
    })
  })
}
export function deleteApi(id, moduleName) {
  return api.delete(`/remotedeployment/${id}`, {
    params: {
      configType: configType[moduleName],
    },
    message: __rootT('archived_successfully', {
      resource: __rootTc(moduleName, id.length),
    }),
  })
}
export function bulkDeleteApi(moduleName, ids, additionalParams = {}) {
  return api
    .delete(`/remotedeployment/bulk/delete`, {
      data: { objectIds: ids },
      params: {
        ...additionalParams,
      },
      notify: false,
    })
    .then((data) => {
      if (data.successIds && data.successIds.length) {
        successToast(
          `${__rootT(
            additionalParams.forceDelete ? 'deleted_successfully' : 'archived_successfully',
            {
              resource: data.successIds.length > 1 ? __rootTc(moduleName, 2) : __rootTc(moduleName),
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
    .catch((e) => {
      errorToast(((e.response || {}).data || {}).userMessage)
      return { failed: [] }
    })
}
export function bulkUpdateApi(moduleName, ids, data, additionalParams = {}) {
  const payload = {
    objectIds: ids,
    updateMap: data,
  }
  return api
    .patch('remotedeployment/bulk/update', payload, {
      notify: false,
      params: {
        ...additionalParams,
      },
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
