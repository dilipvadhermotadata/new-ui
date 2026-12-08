import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { transformPriority, transformPriorityForServer } from '@data/priority'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function createPriorityApi(data) {
  const requestData = transformPriorityForServer(data)
  return api
    .post('priority', requestData, {
      message: __rootT('added_successfully', {
        resource: __rootTc('priority'),
      }),
    })
    .then(transformPriority)
}

export function removePriorityApi(data) {
  return api.delete(`priority/${data.id}`, {
    message: __rootT('removed_successfully', {
      resource: __rootTc('priority'),
    }),
  })
}

export function updatePriorityApi(data) {
  const updateData = transformPriorityForServer(data)
  return api
    .patch(`priority/${data.id}`, updateData, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('priority'),
      }),
    })
    .then(transformPriority)
}

export function updatePrioritiesApi(data) {
  const patchData = {}
  data.map((c, index) => {
    patchData[c.id] = { name: c.name, objOrder: index + 1 }
  })
  return api.patch(`priority/bulk/update`, patchData, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('priority', 2),
    }),
  })
}
