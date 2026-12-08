import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { transformImpact, transformImpactForServer } from '@data/impact'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function createImpactApi(data) {
  const requestData = transformImpactForServer(data)
  return api
    .post('impact', requestData, {
      message: __rootT('added_successfully', {
        resource: __rootTc('impact'),
      }),
    })
    .then(transformImpact)
}

export function removeImpactApi(data) {
  return api.delete(`impact/${data.id}`, {
    message: __rootT('removed_successfully', {
      resource: __rootTc('impact'),
    }),
  })
}

export function updateImpactApi(data) {
  const updateData = transformImpactForServer(data)
  return api
    .patch(`impact/${data.id}`, updateData, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('impact'),
      }),
    })
    .then(transformImpact)
}

export function updateImpactsApi(data) {
  const patchData = {}
  data.map((c, index) => {
    patchData[c.id] = { name: c.name, objOrder: index + 1 }
  })
  return api.patch(`impact/bulk/update`, patchData, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('impact', 2),
    }),
  })
}
