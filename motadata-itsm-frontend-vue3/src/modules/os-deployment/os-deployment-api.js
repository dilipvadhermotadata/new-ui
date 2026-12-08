import api from '@/api'
import {
  transformDeploymentTask,
  transformDeploymentTaskForServer,
  transformImage,
  transformImageForServer,
  transformImageUpdateForServer,
  transformInstallation,
} from '@/data/os-deployment'
import { buildFlatQualificationStructure } from '@/data/qualification'
import { getRootTranslator } from '@/utils/get-module-translator'

const __rootT = getRootTranslator()

// ── Deployment Task APIs ──
// Base: /os_deployment/deployment

export function searchDeploymentTasksApi(searchCriterias, limit, offset, sortedColumn) {
  const qualDetails = Array.isArray((searchCriterias || {}).quals)
    ? [...searchCriterias.quals]
    : searchCriterias && searchCriterias.type
      ? [searchCriterias]
      : []
  return api
    .post(
      '/os_deployment/deployment/search/byqual',
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
        notification: {
          error: { message: __rootT('error') },
        },
      }
    )
    .then((data) => ({
      items: (data.objectList || []).map(transformDeploymentTask),
      total: data.totalCount || data.totalSize || 0,
    }))
}

export function getDeploymentTaskApi(id) {
  return api.get(`/os_deployment/deployment/${id}`).then(transformDeploymentTask)
}

export function createDeploymentTaskApi(data) {
  return api
    .post('/os_deployment/deployment', transformDeploymentTaskForServer(data))
    .then(transformDeploymentTask)
}

export function updateDeploymentTaskApi(data) {
  return api
    .patch(`/os_deployment/deployment/${data.id}`, transformDeploymentTaskForServer(data))
    .then(transformDeploymentTask)
}

export function deleteDeploymentTaskApi(id) {
  return api.delete(`/os_deployment/deployment/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootT('deployment'),
    }),
  })
}

export function regeneratePasscodeApi(id) {
  // Uses PATCH to update passcode — backend generates new one
  return api
    .patch(`/os_deployment/deployment/${id}`, { passcode: null })
    .then(transformDeploymentTask)
}

// ── Image APIs ──
// Base: /os_deployment/image

export function getImageApi(id) {
  return api.get(`/os_deployment/image/${id}`).then(transformImage)
}

export function searchImagesApi(searchCriterias, limit, offset, sortedColumn) {
  const qualDetails = [...((searchCriterias || {}).quals || [])]
  return api
    .post(
      '/os_deployment/image/search/byqual',
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
        },
        notification: {
          error: { message: __rootT('error') },
        },
      }
    )
    .then((data) => ({
      items: (data.objectList || []).map(transformImage),
      total: data.totalCount || data.totalSize || 0,
    }))
}

export function createImageApi(data) {
  return api.post('/os_deployment/image', transformImageForServer(data)).then(transformImage)
}

export function updateImageApi(data) {
  return api
    .patch(`/os_deployment/image/${data.id}`, transformImageUpdateForServer(data))
    .then(transformImage)
}

export function deleteImageApi(id) {
  return api.delete(`/os_deployment/image/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootT('image_singular'),
    }),
  })
}

// ── Installation APIs ──
// Base: /os_deployment (installation nested under deployment id)

export function searchInstallationsApi(deploymentId, searchCriterias, limit, offset) {
  const qualDetails = [...((searchCriterias || {}).quals || [])]
  return api
    .post(
      `/os_deployment/${deploymentId}/installation/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notification: {
          error: { message: __rootT('error') },
        },
      }
    )
    .then((data) => ({
      items: (data.objectList || []).map(transformInstallation),
      total: data.totalCount || data.totalSize || 0,
    }))
}
