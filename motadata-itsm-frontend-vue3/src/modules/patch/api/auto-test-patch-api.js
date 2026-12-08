import api from '@api'
import {
  transformAutoPatchForList,
  transformAutoPatchForServer,
  transformAutoTestDeployment,
} from '@data/patch'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const buildDeploymentQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(
      buildRelationalQualificationStructure(
        'name',
        'contains',
        qualificationFactors.name,
        'string',
        'db'
      )
    )
  }
  if (qualificationFactors.pending) {
    quals.push(
      buildRelationalQualificationStructure(
        'testStatus',
        'in',
        qualificationFactors.pending,
        'enum',
        'db'
      )
    )
  }
  if (qualificationFactors.completed) {
    quals.push(
      buildRelationalQualificationStructure(
        'testStatus',
        'in',
        qualificationFactors.completed,
        'enum',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function getApi(limit, offset) {
  return api
    .post(
      '/autopatchtest/search/byqual',
      {},
      {
        params: {
          offset: offset || 0,
          size: limit || 1000,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformAutoPatchForList) : [],
        total: data.totalCount,
      }
    })
}

export function deleteApi(data) {
  return api.delete(`/autopatchtest/${data.id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('auto_patch_test'),
    }),
  })
}

export function updateApi(data) {
  return api
    .patch(`/autopatchtest/${data.id}`, transformAutoPatchForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('auto_patch_test'),
      }),
    })
    .then(transformAutoPatchForList)
}

export function toggleEnableApi(id, data) {
  return api
    .patch(`/autopatchtest/${id}`, data, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('auto_patch_test'),
      }),
    })
    .then(transformAutoPatchForList)
}

export function createApi(data) {
  return api
    .post('/autopatchtest', transformAutoPatchForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('auto_patch_test'),
      }),
    })
    .then(transformAutoPatchForList)
}

export function getAutoPatchDeploymentsApi(filters, limit, offset, id) {
  return api
    .post(
      `/autopatchtest/${id}/deployments`,
      filters ? { qualDetails: buildDeploymentQualifications(filters) } : {},
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformAutoTestDeployment),
        total: data.totalCount,
      }
    })
}

export function markDeploymentAsFailedApi(id) {
  return api.post(`/remotedeployment/${id}/failed`).then(transformAutoTestDeployment)
}
