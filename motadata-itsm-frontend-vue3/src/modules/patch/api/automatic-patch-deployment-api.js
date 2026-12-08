import api from '@api'
import {
  transformAutoPatchDeploymentList,
  transformAutoPatchDeploymentForServer,
} from '@data/automatic-patch-deployment'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()
export function getAutomaticPatchDeploymentsApi(filter, limit, offset) {
  return api
    .post(
      `autopatchdeploy/search/byqual`,
      {},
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
        items: (data.objectList || []).map(transformAutoPatchDeploymentList) || [],
        total: data.totalCount,
      }
    })
}

export function createAutomaticPatchDeploymentApi(data) {
  return api
    .post('/autopatchdeploy', transformAutoPatchDeploymentForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('automatic_patch_deployment'),
      }),
    })
    .then(transformAutoPatchDeploymentList)
}

export function updateAutomaticPatchDeploymentApi(data) {
  return api
    .patch(`/autopatchdeploy/${data.id}`, transformAutoPatchDeploymentForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('automatic_patch_deployment'),
      }),
    })
    .then(transformAutoPatchDeploymentList)
}
export function deleteAutomaticPatchDeploymentApi(id) {
  return api.delete(`/autopatchdeploy/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('automatic_patch_deployment'),
    }),
  })
}

export function getAutomaticPatchDeploymentApi(id) {
  return api.get(`/autopatchdeploy/${id}`).then(transformAutoPatchDeploymentList)
}

export function toggleEnablePatchDeploymentApi(data) {
  return api
    .patch(`/autopatchdeploy/${data.id}`, data, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('automatic_patch_deployment'),
      }),
    })
    .then(transformAutoPatchDeploymentList)
}
