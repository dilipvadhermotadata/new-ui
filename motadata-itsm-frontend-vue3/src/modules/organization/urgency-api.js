import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { transformUrgency, transformUrgencyForServer } from '@data/urgency'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function createUrgencyApi(data) {
  const requestData = transformUrgencyForServer(data)
  return api
    .post('urgency', requestData, {
      message: __rootT('added_successfully', {
        resource: __rootTc('urgency'),
      }),
    })
    .then(transformUrgency)
}

export function removeUrgencyApi(data) {
  return api.delete(`urgency/${data.id}`, {
    message: __rootT('removed_successfully', {
      resource: __rootTc('urgency'),
    }),
  })
}

export function updateUrgencyApi(data) {
  const updateData = transformUrgencyForServer(data)
  return api
    .patch(`urgency/${data.id}`, updateData, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('urgency'),
      }),
    })
    .then(transformUrgency)
}

export function updateUrgenciesApi(data) {
  const patchData = {}
  data.map((c, index) => {
    patchData[c.id] = { name: c.name, objOrder: index + 1 }
  })
  return api.patch(`urgency/bulk/update`, patchData, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('urgency', 2),
    }),
  })
}
