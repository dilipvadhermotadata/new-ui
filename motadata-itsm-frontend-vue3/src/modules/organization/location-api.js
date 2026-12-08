import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { transformLocation, transformLocationForServer } from '@data/location'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function createLocationsApi(data) {
  const updateData = transformLocationForServer(data)
  return api
    .post('location', updateData, {
      message: __rootT('added_successfully', {
        resource: __rootTc('location'),
      }),
    })
    .then(transformLocation)
}

export function removeLocationApi(data) {
  return api.delete(`location/${data.id}`, {
    message: __rootT('removed_successfully', {
      resource: __rootTc('location'),
    }),
  })
}

export function updateLocationApi(data) {
  const updateData = transformLocationForServer(data)
  return api
    .patch(`location/${data.id}`, updateData, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('location'),
      }),
    })
    .then(transformLocation)
}

export function updateLocationsApi(data) {
  const patchData = {}
  data.map((c, index) => {
    patchData[c.id] = { name: c.name, objOrder: index + 1 }
  })
  return api.patch('location/bulk/update', patchData, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('location'),
    }),
  })
}
